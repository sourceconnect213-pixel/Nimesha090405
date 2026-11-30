/* HEXORA — small interactions on every page, added in one place:
   • cards: a soft light follows the mouse over any card (packages, shop items, services, FAQ, reasons …);
   • main buttons lean a little toward the mouse (magnetic) and come back when it leaves;
   • a press on a button, chip or tab sends a ripple out from the finger / pointer;
   • a thin line at the very top shows how far down the page you are.
   Mouse-only effects stay off on touch screens; under "reduce motion" only the progress line stays (no movement). */
(function () {
  "use strict";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- 1. light on cards (mouse) ---------- */
  const CARDS = ".pkc, .sp-tile, .sp-card, .price-card, .term, .service, .svc-box, .faq details, .acc-proj, .cart-item, .pd-box, .lx-specs li, .work-grid > *, .reviews-grid > *, .timeline li, .shop-sec .sp-row > *";
  if (fine && !reduce) {
    let cur = null;
    document.addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse") return;
      const card = e.target.closest && e.target.closest(CARDS);
      if (card !== cur) { if (cur) cur.classList.remove("fx-lit"); cur = card; }
      if (!card) return;
      if (!card.__fx) {   // the light layer is added the first time a card is touched
        card.__fx = document.createElement("span"); card.__fx.className = "fx-sheen"; card.__fx.setAttribute("aria-hidden", "true");
        if (getComputedStyle(card).position === "static") card.classList.add("fx-rel");
        card.appendChild(card.__fx);
      }
      const r = card.getBoundingClientRect();
      card.style.setProperty("--fx-x", (e.clientX - r.left).toFixed(0) + "px");
      card.style.setProperty("--fx-y", (e.clientY - r.top).toFixed(0) + "px");
      card.classList.add("fx-lit");
    }, { passive: true });
    document.addEventListener("pointerleave", () => { if (cur) { cur.classList.remove("fx-lit"); cur = null; } });
  }

  /* ---------- 2. magnetic main buttons (mouse) ---------- */
  const MAG = ".btn-primary, .btn-lg, .lx-chip, .wa-float, .hx-cart, .hx-acc";
  if (fine && !reduce) {
    let held = null;
    const free = b => { if (b) { b.classList.remove("fx-mag"); b.style.removeProperty("--fx-tx"); b.style.removeProperty("--fx-ty"); } };
    document.addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse") return;
      const b = e.target.closest && e.target.closest(MAG);
      if (b !== held) { free(held); held = b; }
      if (!b) return;
      const r = b.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      b.classList.add("fx-mag");
      b.style.setProperty("--fx-tx", (dx * Math.min(6, r.width * .04)).toFixed(1) + "px");
      b.style.setProperty("--fx-ty", (dy * 3).toFixed(1) + "px");
    }, { passive: true });
    document.addEventListener("pointerleave", () => { free(held); held = null; });
  }

  /* ---------- 3. ripple on press (mouse and touch) ---------- */
  const PRESS = ".btn, .lx-chip, .cat-tab, .pk-view, .fv, .acc-link, .hx-dock a, .hx-dock button, .nsp-col li a, .faq summary";
  if (!reduce) {
    document.addEventListener("pointerdown", e => {
      if (e.button > 0) return;
      const el = e.target.closest && e.target.closest(PRESS); if (!el || el.disabled) return;
      const r = el.getBoundingClientRect(), size = Math.max(r.width, r.height) * 2.2;
      let clip = el.querySelector(":scope > .fx-rip-clip");
      if (!clip) {
        clip = document.createElement("span"); clip.className = "fx-rip-clip"; clip.setAttribute("aria-hidden", "true");
        if (getComputedStyle(el).position === "static") el.classList.add("fx-rel");
        el.appendChild(clip);
      }
      const dot = document.createElement("span"); dot.className = "fx-rip";
      dot.style.cssText = "width:" + size + "px;height:" + size + "px;left:" + (e.clientX - r.left - size / 2) + "px;top:" + (e.clientY - r.top - size / 2) + "px";
      clip.appendChild(dot);
      dot.addEventListener("animationend", () => dot.remove());
    }, { passive: true });
  }

  /* ---------- 4. how far down the page ---------- */
  const bar = document.createElement("div"); bar.className = "fx-progress"; bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  let ticking = false;
  const paint = () => {
    ticking = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 40 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    bar.style.transform = "scaleX(" + p.toFixed(4) + ")";
    bar.classList.toggle("on", p > 0.002);
  };
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }, { passive: true });
  window.addEventListener("resize", paint);
  paint();
})();
