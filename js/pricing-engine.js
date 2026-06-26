// pricing-engine.js
//
// FEATURE 1 — Matrix-Driven Pricing & Performance-Isolated Currency Switcher
//
// Design constraints from the brief:
//   - Final values computed from a multi-dimensional config matrix
//     (tier × billing cycle × currency), never hardcoded per-view.
//   - Annual cycle applies a flat 20% discount multiplier.
//   - Regional tariff variables factor into the final number.
//   - Changing currency or billing cycle must NOT re-render the parent
//     or any sibling layout block — only the specific text nodes that
//     hold the price strings may mutate.
//
// Approach: a tiny pub/sub store + direct textContent writes via
// pre-cached node references. No virtual DOM, no component tree,
// no top-down re-render of any kind. Each price card subscribes once
// at init and updates only its own three text nodes thereafter.

/* ----------------------------------------------------------
   1. THE MATRIX
   Base rate is the USD monthly rate. Every other number is DERIVED:
     annualMonthly = base * (1 - ANNUAL_DISCOUNT)
     localized     = derived * fxRate(currency) * (1 + tariff(currency))
   Nothing below is a pre-baked "final" price — they're all inputs.
---------------------------------------------------------- */

const ANNUAL_DISCOUNT = 0.20; // flat 20% annual discount multiplier, per brief

const BASE_RATES_USD_MONTHLY = {
  starter: 0,
  growth: 49,
  scale: 199,
};

// fxRate: units of local currency per 1 USD (illustrative, swap for live rates in prod)
// tariff: regional tariff variable layered on top of the converted price
const CURRENCY_MATRIX = {
  USD: { symbol: "$", fxRate: 1,    tariff: 0,    code: "USD" },
  EUR: { symbol: "€", fxRate: 0.92, tariff: 0.03, code: "EUR" },
  INR: { symbol: "₹", fxRate: 83.1, tariff: 0.08, code: "INR" },
};

const CYCLES = {
  monthly: { label: "/mo",               multiplier: 1 },
  annual:  { label: "/mo, billed yearly", multiplier: 1 - ANNUAL_DISCOUNT },
};

/**
 * Pure function: derive the final displayed amount for one tier.
 * tier × cycle × currency -> number. No caching of "final" values —
 * always recomputed from the matrix so nothing is hardcoded per view.
 * FIX: early-return for free tier moved BEFORE expensive math.
 */
function computePrice(tier, cycleKey, currencyKey) {
  const base = BASE_RATES_USD_MONTHLY[tier];

  // Free tier always renders as 0 — skip currency/cycle math entirely.
  if (base === 0) return 0;

  const cycle    = CYCLES[cycleKey];
  const currency = CURRENCY_MATRIX[currencyKey];

  const discounted = base * cycle.multiplier;
  const converted  = discounted * currency.fxRate;
  const withTariff = converted * (1 + currency.tariff);

  return Math.round(withTariff);
}

/* ----------------------------------------------------------
   2. TINY STORE (pub/sub) — the ONLY shared state.
   Subscribers are leaf-level price cards, never a parent container.
---------------------------------------------------------- */

function createStore(initial) {
  let state = { ...initial };
  const subscribers = new Set();

  return {
    getState: () => state,
    setState(patch) {
      state = { ...state, ...patch };
      // Notify leaf subscribers directly — no tree walk, no re-render call.
      subscribers.forEach((fn) => fn(state));
    },
    subscribe(fn) {
      subscribers.add(fn);
      return () => subscribers.delete(fn);
    },
  };
}

const pricingStore = createStore({ cycle: "monthly", currency: "USD" });

/* ----------------------------------------------------------
   3. DOM WIRING — isolated text-node updates only.
   Each card caches refs to its OWN three spans once. Updates never
   touch .price-card, .pricing-grid, or any ancestor.
---------------------------------------------------------- */

function initPriceCard(cardEl) {
  const tier     = cardEl.dataset.tier;
  const symbolEl = cardEl.querySelector("[data-price-symbol]");
  const amountEl = cardEl.querySelector("[data-price-amount]");
  const periodEl = cardEl.querySelector("[data-price-period]");

  function render(state) {
    const { cycle, currency } = state;
    const price = computePrice(tier, cycle, currency);
    const meta  = CURRENCY_MATRIX[currency];
    const isFree = BASE_RATES_USD_MONTHLY[tier] === 0;

    // FIX: removed redundant ternary — symbol is always meta.symbol.
    symbolEl.textContent = meta.symbol;
    amountEl.textContent = price.toLocaleString("en-US");
    // FIX: free tier label is based on the tier being free, not computed price.
    periodEl.textContent = isFree ? "/forever" : CYCLES[cycle].label;
  }

  pricingStore.subscribe(render);
  render(pricingStore.getState()); // initial paint
}

function initBillingToggle() {
  const buttons = document.querySelectorAll(".toggle-btn[data-cycle]");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const cycle = btn.dataset.cycle;
      buttons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      pricingStore.setState({ cycle });
    });
  });
}

function initCurrencySwitcher() {
  const trigger     = document.getElementById("currency-picker");
  const list        = document.querySelector(".currency-list");
  const symbolLabel = trigger.querySelector("[data-currency-symbol]");
  const codeLabel   = trigger.querySelector("[data-currency-code]");
  const footnoteCode = document.querySelector("[data-currency-code-inline]");

  function closeList() {
    list.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
  }
  function openList() {
    list.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
  }

  trigger.addEventListener("click", () => {
    list.hidden ? openList() : closeList();
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".currency-select")) closeList();
  });

  list.querySelectorAll("[data-currency]").forEach((opt) => {
    opt.addEventListener("click", () => {
      const currency = opt.dataset.currency;
      const meta = CURRENCY_MATRIX[currency];

      list.querySelectorAll("[data-currency]").forEach((o) =>
        o.setAttribute("aria-selected", String(o === opt))
      );

      // Isolated text-node updates on the trigger label + footnote only.
      symbolLabel.textContent = meta.symbol;
      codeLabel.textContent   = meta.code;
      if (footnoteCode) footnoteCode.textContent = meta.code;

      pricingStore.setState({ currency });
      closeList();
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".price-card").forEach(initPriceCard);
  initBillingToggle();
  initCurrencySwitcher();
});

export { computePrice, CURRENCY_MATRIX, CYCLES, pricingStore };
