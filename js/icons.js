// icons.js
// Wires every [data-icon] element to the real SVG pack via CSS mask-image,
// so icons inherit `background-color` (theme-able) instead of being baked
// black-on-transparent. No external icon library used — assets only.

const ICON_BASE = "./assets/svgs/";

function applyIcons(root = document) {
  const nodes = root.querySelectorAll("[data-icon]");
  nodes.forEach((el) => {
    const name = el.getAttribute("data-icon");
    const url = `${ICON_BASE}${name}.svg`;
    el.style.maskImage = `url("${url}")`;
    el.style.webkitMaskImage = `url("${url}")`;
    el.setAttribute("role", el.getAttribute("role") || "presentation");
  });
}

document.addEventListener("DOMContentLoaded", () => applyIcons());

export { applyIcons };
