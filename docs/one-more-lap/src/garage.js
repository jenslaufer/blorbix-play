// What can be bought, and who may use it. Looks only: nothing here may change the driving or the times.
// Sold through ExtCharge; unlocks come only from its paidPlans, never from the ?extcharge=paid return flag.
import { APP_ID, PREVIEW } from './config.js';
import ExtChargeWeb from './ExtChargeWeb.js';

export const CARS = ['yellow', 'red', 'police', 'ladybug', 'shark', 'melon', 'unicorn', 'gold'];
const FREE = ['yellow', 'red'];
const PACK = ['police', 'ladybug', 'shark', 'melon', 'unicorn'];
/** A plan keeps its content for ever; later cars get a new plan. Prices live in ExtCharge; `cents` is for the preview only. */
export const PLANS = {
  'pack-cars': { unlocks: PACK, cents: 199 },
  'pack-night': { unlocks: ['night'], cents: 199 },
  'supporter-2026a': { unlocks: [...PACK, 'night', 'gold'], cents: 499 },
};
export const SHOP = !!APP_ID || PREVIEW;
export const WITHDRAW_URL = APP_ID ? `https://pay.extcharge.com/extension/${APP_ID}/withdraw` : 'https://blorbix.games/widerruf.html';

/** 'free', 'owned', 'trial' (one race per visit and item), 'locked', or 'hidden' without a shop. */
export function access(key, { owned, tried, shop }) {
  if (FREE.includes(key)) return 'free';
  if (owned.has(key)) return 'owned';
  if (!shop) return 'hidden';
  return tried.has(key) ? 'locked' : 'trial';
}
/** What to store: never a trial, which leaves the saved car as it was. `mine(key)` is true for free and owned. */
export const lasting = (wear, kept, mine) => ({ car: [wear.car, kept.car].find(k => mine(k)) ?? 'yellow', night: wear.night && mine('night') });
export const unlocks = paidPlans => paidPlans.flatMap(p => PLANS[p]?.unlocks ?? []);
/** Plans that still add something. */
export const openPlans = owned => Object.keys(PLANS).filter(p => !PLANS[p].unlocks.every(k => owned.has(k)));

const PENDING_MS = 864e5; // a payment nobody confirms closes the shop for a day at most

/** `memory` keeps a payment under way across reloads: the address says "paid" only once. */
export function createShop(client = APP_ID ? ExtChargeWeb(APP_ID) : null, memory = { load: (_, d) => d, save() {} }) {
  const owned = new Set();
  let plans = [];
  return {
    owned,
    /** 'ready' once the purchases are known; only then may anything be sold, or a buyer could pay twice.
        Before: 'checking' or 'confirming' (just paid). Given up: 'payFailed' or 'unconfirmed'. */
    state: client ? 'checking' : 'ready',
    /** Once on load; returns the text key of the news for a returning player. No stored key means no request;
        a failure counts as "nothing bought", the game always starts. */
    async load({ search = globalThis.location?.search, tries = 30, wait = 2000, now = Date.now() } = {}) {
      if (!client) return;
      const query = new URLSearchParams(search), returned = query.get('extcharge');
      let pending = memory.load('pending', null);
      if (returned === 'paid' && PLANS[query.get('plan')]) memory.save('pending', pending = { plan: query.get('plan'), at: now });
      const bought = pending && now - pending.at < PENDING_MS && pending.plan;
      if (bought) this.state = 'confirming';
      let user;
      try { ({ user } = await client.handleReturn()); } catch { /* asked again below */ }
      const known = () => user && (!bought || user.paidPlans.includes(bought));
      for (; !known() && tries; tries--) {
        await new Promise(r => setTimeout(r, wait));
        user = await client.getUser().catch(() => user);
      }
      unlocks(user?.paidPlans ?? []).forEach(k => owned.add(k));
      this.state = known() ? 'ready' : bought ? 'unconfirmed' : 'payFailed';
      if (!known()) return;
      if (pending) memory.save('pending', null);
      if (bought) return 'thanks';
      if (returned === 'login') return !user.email ? 'loginFailed' : owned.size ? 'restored' : 'nothingFound';
    },
    /** Fetched only when the garage opens: who never looks sends ExtCharge nothing. */
    async loadPrices() {
      if (plans.length) return;
      if (!client) plans = Object.entries(PLANS).map(([nickname, p]) => ({ nickname, unitAmountCents: p.cents, currency: 'eur' }));
      else plans = await client.getPlans().catch(() => []);
    },
    /** Undefined while unknown: a plan without a price is not offered. */
    price(plan, lang) {
      const p = plans.find(q => q.nickname === plan);
      return p && new Intl.NumberFormat(lang, { style: 'currency', currency: p.currency.toUpperCase() }).format(p.unitAmountCents / 100);
    },
    async buy(plan) { if (!client) return false; await client.openPaymentPage(plan); return true; },
    async restore() { if (!client) return false; await client.openLoginPage(); return true; },
  };
}
