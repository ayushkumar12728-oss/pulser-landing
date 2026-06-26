// bento-accordion.js
//
// FEATURE 2 — Bento-to-Accordion Wrapper with State Persistence
//
// Design constraints from the brief:
//   - Desktop: Bento grid. Mobile: fluid touch-optimized Accordion.
//     Same component, CSS reflows the layout — no separate mobile DOM.
//   - Context Lock Constraint: if the user is hovering/interacting
//     with a bento node on desktop and resizes past the mobile
//     breakpoint mid-interaction, that exact active index must
//     transfer to the Accordion and open smoothly.
//   - No external UI/animation libraries (Radix, Headless UI, Framer
//     Motion, etc). Hand-rolled state + native CSS transitions only.
//
// Single source of truth: `activeIndex` lives on the wrapper itself
// (data-active attribute) and in module state — not duplicated per
// breakpoint. Both the hover behavior (desktop) and click behavior
// (mobile/accordion) write to the SAME setActive() function.

const MOBILE_BREAKPOINT = 760; // matches css/components.css grid breakpoint

const wrap = document.getElementById("bento-wrap");
let nodes = [];
let activeIndex = null;
let isDesktop = window.matchMedia(`(min-width: ${MOBILE_BREAKPOINT}px)`).matches;

function getNodes() {
  return Array.from(wrap.querySelectorAll(".bento-node"));
}

/**
 * Single mutation point for "what's open." Both desktop hover and
 * mobile click route through here, so there is exactly one place
 * that can ever disagree about which index is active.
 */
function setActive(index, { fromHover = false } = {}) {
  activeIndex = index;
  wrap.dataset.active = index === null ? "" : String(index);

  nodes.forEach((node, i) => {
    const isOpen = i === index;
    const trigger = node.querySelector(".bento-trigger");
    node.classList.toggle("is-active", isOpen);
    trigger.setAttribute("aria-expanded", String(isOpen));
  });
}

function initTriggers() {
  nodes = getNodes();

  nodes.forEach((node, i) => {
    const trigger = node.querySelector(".bento-trigger");

    // Click works identically in both layouts — toggles this index.
    trigger.addEventListener("click", () => {
      setActive(activeIndex === i ? null : i);
    });

    // Hover only matters on desktop (bento). It's harmless on touch
    // devices since they won't fire hover events meaningfully.
    node.addEventListener("mouseenter", () => {
      if (isDesktop) setActive(i, { fromHover: true });
    });
  });
}

/**
 * THE CONTEXT LOCK.
 * matchMedia listener (not a debounced `resize` poll) fires the instant
 * the viewport crosses the breakpoint — including mid-interaction.
 * Whatever `activeIndex` currently is (set by the hover handler above)
 * is preserved as-is; we only flip the `isDesktop` flag and let CSS
 * handle the visual reflow. Because setActive() already keeps every
 * node's open/closed class in sync continuously, there is nothing
 * extra to "transfer" — the accordion panel for the same index is
 * already marked is-active and will animate open via the existing
 * max-height transition the moment the grid collapses to one column.
 */
function watchBreakpoint() {
  const mq = window.matchMedia(`(min-width: ${MOBILE_BREAKPOINT}px)`);
  mq.addEventListener("change", (e) => {
    isDesktop = e.matches;
    // No explicit re-open call needed: activeIndex already reflects
    // the last hovered (desktop) or tapped (mobile) node, and the
    // is-active class + aria-expanded state already match it.
    // CSS transition (--t-structural) handles the smooth visual settle.
  });
}

document.addEventListener("DOMContentLoaded", () => {
  if (!wrap) return;
  initTriggers();
  watchBreakpoint();
});

export { setActive };
