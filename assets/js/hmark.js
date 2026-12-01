/* HEXORA — the H in the home page's top section: the logo's own H.
   • Where WebGL works, main.js mounts the solid 3D H (hx3d.js, kind "logo": its outline comes from a 3D model of the logo made
     with Higgsfield). This file then writes where it should face (--hm-rx, --hm-ry, --hm-yaw in degrees, --hm-pop) on the holder.
   • Until then, and where 3D is not possible, a picture of the same H is shown (assets/img/hero/h-mark*.webp) and leans in CSS.
   What you can do with it:
   • it leans toward the pointer (anywhere over the top section); on the picture a light glare slides across it;
   • drag it sideways (mouse or finger) and it turns: the 3D H all the way round, then it settles facing you again;
     the picture only so far, then it swings back;
   • a click / tap makes it pulse; at rest it floats slowly (CSS);
   • while the page scrolls the story (story.js writes --turn on the holder) it turns a little with it.
   One requestAnimationFrame loop, only while the H is on screen and still moving; it stops once it settles. "Reduce motion": it stays still. */
(function () {
  "use strict";
  const box = document.querySelector("[data-hmark]");
  if (!box) return;
  const tilt = box.querySelector(".hm-tilt");
  if (!tilt) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const area = box.closest("section") || document.body;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const solid = () => box.classList.contains("hx3d-on");   // the 3D H is drawn

  // where it is (cur) and where it is going (to); spin is the drag turn, with its speed
  const cur = { rx: 0, ry: 0, gx: 50, gy: 30, s: 1 };
  const to = { rx: 0, ry: 0, gx: 50, gy: 30, s: 1 };
  let spin = 0, spinV = 0, drag = null, raf = 0, onScreen = true, pop = 0;

  function set() {
    const st = tilt.style, three = solid();
    // the picture leans in CSS; the 3D H is turned by hx3d.js, so the picture's holder stays flat then
    st.setProperty("--rx", (three ? 0 : cur.rx).toFixed(2) + "deg");
    st.setProperty("--ry", (three ? 0 : cur.ry + spin).toFixed(2) + "deg");
    st.setProperty("--s", (three ? 1 : cur.s).toFixed(4));
    st.setProperty("--gx", cur.gx.toFixed(1) + "%");
    st.setProperty("--gy", cur.gy.toFixed(1) + "%");
    st.setProperty("--pop", pop.toFixed(3));
    const b = box.style;
    b.setProperty("--hm-rx", cur.rx.toFixed(2));
    b.setProperty("--hm-ry", cur.ry.toFixed(2));
    b.setProperty("--hm-yaw", spin.toFixed(2));
    b.setProperty("--hm-pop", (pop + (cur.s - 1) * 4).toFixed(3));
  }
  if (reduce) { set(); return; }

  function frame() {
    raf = 0;
    const turn = parseFloat(box.style.getPropertyValue("--turn")) || 0;   // the scroll story
    const three = solid();
    const k = drag ? .35 : .1;
    const ry = to.ry + (three ? 0 : Math.sin(turn * Math.PI) * 24);       // hx3d.js adds the story's turn itself
    cur.rx += (to.rx - cur.rx) * k;
    cur.ry += (ry - cur.ry) * k;
    cur.gx += (to.gx - cur.gx) * .12;
    cur.gy += (to.gy - cur.gy) * .12;
    cur.s += (to.s - cur.s) * .18;
    if (!drag) {
      // let go: it keeps turning a moment, then settles. The 3D H comes to rest facing you (the nearest whole turn),
      // the picture swings back to the front with a bounce.
      const rest = three ? Math.round(spin / 360) * 360 : 0;
      if (three && Math.abs(spinV) > 1.2) { spin += spinV; spinV *= .93; }
      else { spinV += (rest - spin) * .045; spinV *= .86; spin += spinV; }
      if (Math.abs(spin - rest) < .02 && Math.abs(spinV) < .02) { spin = 0; spinV = 0; }
    }
    pop *= .9; if (pop < .002) pop = 0;
    set();
    const still = !drag && !spin && !pop && Math.abs(to.rx - cur.rx) < .02 && Math.abs(ry - cur.ry) < .02 &&
      Math.abs(to.gx - cur.gx) < .1 && Math.abs(to.gy - cur.gy) < .1 && Math.abs(to.s - cur.s) < .001;
    if (onScreen && !still) raf = requestAnimationFrame(frame);   // settled: the loop stops until something moves it
  }
  const wake = () => { if (!raf && onScreen) raf = requestAnimationFrame(frame); };

  // lean toward the pointer while it is over the top section
  function aim(x, y) {
    const r = box.getBoundingClientRect(); if (!r.width) return;
    const dx = clamp((x - (r.left + r.width / 2)) / (r.width * .9), -1, 1);
    const dy = clamp((y - (r.top + r.height / 2)) / (r.height * .9), -1, 1);
    to.ry = dx * 20; to.rx = dy * 14 * (solid() ? 1 : -1);
    to.gx = clamp((x - r.left) / r.width * 100, -20, 120);
    to.gy = clamp((y - r.top) / r.height * 100, -20, 120);
    wake();
  }
  if (fine) {
    area.addEventListener("pointermove", e => { if (e.pointerType === "mouse" && !drag) aim(e.clientX, e.clientY); }, { passive: true });
    area.addEventListener("pointerleave", () => { to.rx = 0; to.ry = 0; to.gx = 50; to.gy = 30; wake(); });
  }

  // drag to turn it (sideways); a short press without moving is a tap
  box.addEventListener("pointerdown", e => {
    if (e.button > 0) return;
    drag = { x: e.clientX, y: e.clientY, last: e.clientX, moved: false, id: e.pointerId };
    box.classList.add("hm-grab"); to.s = 1.04; wake();
  });
  window.addEventListener("pointermove", e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.last; drag.last = e.clientX;
    if (!drag.moved && Math.abs(e.clientX - drag.x) > 6) {
      drag.moved = true;
      try { box.setPointerCapture(drag.id); } catch (x) { /* already released */ }
    }
    if (drag.moved) {
      if (solid()) { spin += dx * .6; spinV = dx * .6; }   // the 3D H turns all the way round
      else {   // the picture: a rubber band, the further it is turned the harder it gets
        const room = 1 - Math.min(.85, Math.abs(spin) / 55);
        spin = clamp(spin + dx * .55 * room, -46, 46); spinV = dx * .5;
        to.gx = clamp(50 - spin, -20, 120);
      }
    }
    wake();
  }, { passive: true });
  function end(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    const tap = !drag.moved;
    drag = null; box.classList.remove("hm-grab"); to.s = 1; to.gx = 50; to.gy = 30;
    if (tap) { pop = 1; to.s = 1; cur.s = 1.08; box.classList.remove("hm-ring"); void box.offsetWidth; box.classList.add("hm-ring"); }
    wake();
  }
  window.addEventListener("pointerup", end);
  window.addEventListener("pointercancel", end);
  box.addEventListener("animationend", e => { if (e.animationName === "hm-ring") box.classList.remove("hm-ring"); });
  box.addEventListener("dragstart", e => e.preventDefault());

  // only move while it can be seen and the tab is open
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(es => es.forEach(en => { onScreen = en.isIntersecting && !document.hidden; if (onScreen) wake(); })).observe(box);
  }
  document.addEventListener("visibilitychange", () => { onScreen = !document.hidden; if (onScreen) wake(); });
  window.addEventListener("scroll", wake, { passive: true });   // the story turns it while the page scrolls
  if (window.MutationObserver) new MutationObserver(() => { set(); wake(); }).observe(box, { attributes: true, attributeFilter: ["class"] });   // the 3D H arrived
  box.classList.add("hm-live");
  wake();
})();
