// app.js — general page behaviors, none of which touch the pricing
// or bento/accordion state machines (kept fully isolated per the brief).

function initMobileNav() {
  const toggle   = document.querySelector(".nav-toggle");
  const nav      = document.getElementById("mobile-nav");
  const closeBtn = document.querySelector(".mobile-nav-close");
  if (!toggle || !nav) return;

  function close() {
    nav.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
  }

  toggle.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(isOpen));
  });

  closeBtn?.addEventListener("click", close);

  nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", close));
}

function initScrollReveal() {
  const targets = document.querySelectorAll(
    ".features, .pricing, .proof, .faq, .logos, .final-cta"
  );
  targets.forEach((el) => el.setAttribute("data-reveal", ""));

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    // FIX: added rootMargin so elements that are already partially in the
    // viewport on page load (e.g. on direct #anchor navigation) still get
    // revealed immediately instead of staying invisible.
    { threshold: 0.05, rootMargin: "0px 0px -40px 0px" }
  );

  targets.forEach((el) => {
    // FIX: immediately reveal elements already fully above the fold
    // (e.g. the page scrolled past them before JS ran).
    const rect = el.getBoundingClientRect();
    if (rect.bottom < 0) {
      el.classList.add("is-visible");
    } else {
      observer.observe(el);
    }
  });
}

/**
 * Moves the hero trace dot along the decorative SVG path on a loop.
 * Purely cosmetic, runs on the compositor via WAAPI — never touches
 * layout, never affects TTI or the entrance budget.
 */
function initTraceDot() {
  const path = document.getElementById("trace-path");
  const dot  = document.getElementById("trace-dot");
  if (!path || !dot || !("animate" in dot)) return;

  const len    = path.getTotalLength();
  const steps  = 60;
  const points = Array.from({ length: steps + 1 }, (_, i) => {
    const pt = path.getPointAtLength((len / steps) * i);
    return { transform: `translate(${pt.x}px, ${pt.y}px)` };
  });

  dot.animate(points, {
    duration: 6000,
    iterations: Infinity,
    easing: "linear",
  });
}

function initTestimonialCarousel() {
  const track = document.getElementById("testimonial-track");
  const prev  = document.getElementById("proof-prev");
  const next  = document.getElementById("proof-next");
  if (!track || !prev || !next) return;

  function scrollByCard(direction) {
    const card   = track.querySelector(".testimonial");
    const amount = card ? card.getBoundingClientRect().width + 24 : 300;
    track.scrollBy({ left: amount * direction, behavior: "smooth" });
  }

  prev.addEventListener("click", () => scrollByCard(-1));
  next.addEventListener("click", () => scrollByCard(1));
}

function initBackToTop() {
  const btn = document.getElementById("back-to-top");
  if (!btn) return;
  btn.addEventListener("click", () => {
    document.getElementById("top").scrollIntoView({ behavior: "smooth" });
  });
}

function initFaqChevrons() {
  document.querySelectorAll(".faq-item").forEach((details) => {
    const icon = details.querySelector(".faq-chevron .node-icon");
    if (!icon) return;
    details.addEventListener("toggle", () => {
      const name = details.open ? "chevron-up" : "chevron-down";
      icon.dataset.icon = name;
      icon.style.maskImage       = `url("./assets/svgs/${name}.svg")`;
      icon.style.webkitMaskImage = `url("./assets/svgs/${name}.svg")`;
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initMobileNav();
  initScrollReveal();
  initTraceDot();
  initTestimonialCarousel();
  initBackToTop();
  initFaqChevrons();
});
