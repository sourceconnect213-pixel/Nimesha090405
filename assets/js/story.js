/* HEXORA — the home page's two scroll moments.
   1. The story (section[data-story]): on a computer the stage stays on screen while the page scrolls through the
      section; the 3D mark turns (--turn on its holder, read by hx3d.js), the headline gives way to the four promises,
      one by one, then the estimate card settles beside the mark. The progress line in the glass bar follows.
      Phones, tablets, short windows and "reduce motion": nothing is pinned, every part is simply there.
   2. The statement ([data-wh]): its words turn from half-light to full as they cross the middle of the screen,
      and back on the way up (the skill's word-highlight moment). Under "reduce motion" it is in full ink at once.
   Both only read the scroll position and write CSS custom properties / classes, in one rAF per frame. */
(function () {
  "use strict";
  const reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduce = reduceMQ.matches;   // updated below when the setting changes while the page is open
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a), 0, 1);           // 0 before a, 1 after b
  const ease = t => 1 - Math.pow(1 - t, 3);

  /* ---------- 1. the story ---------- */
  const story = document.querySelector("[data-story]");
  const pinMQ = window.matchMedia("(min-width: 1025px) and (min-height: 640px)");
  let pinned = false;
  function setPin() {
    pinned = !!story && !reduce && pinMQ.matches;
    if (story) story.classList.toggle("is-pinned", pinned);
    if (story && !pinned) {   // everything shown, nothing turned
      story.style.cssText = "";
      const obj = story.querySelector(".lx-obj"); if (obj) obj.style.removeProperty("--turn");
    }
  }
  function paintStory() {
    if (!story || !pinned) return;
    const hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hh")) || 0;   // the stage sits under the header
    const r = story.getBoundingClientRect(), run = Math.max(1, r.height - (innerHeight - hh));
    const p = clamp((hh - r.top) / run, 0, 1);
    const copy = 1 - ease(seg(p, .06, .2));                           // the headline steps back
    const s = [seg(p, .2, .3), seg(p, .32, .42), seg(p, .44, .54), seg(p, .56, .66)].map(ease);   // four promises
    const q = ease(seg(p, .72, .86));                                 // the estimate arrives
    const dim = 1 - q;                                                // the promises step back as it does
    const ox = (1 - ease(seg(p, .04, .22))) * 20 - q * 21;            // the mark: right of centre → centre → left (vw)
    const sc = .92 + .12 * ease(seg(p, .04, .22)) - .08 * q;
    const st = story.style;
    // before the stage reaches the header (a notice bar above it), its foot is below the screen: the glass bar rides up by that much
    const stage = story.querySelector(".lx-stage"), sr = stage ? stage.getBoundingClientRect() : null;
    st.setProperty("--lift", (sr ? Math.max(0, Math.round(sr.bottom - innerHeight)) : 0) + "px");
    st.setProperty("--p", p.toFixed(4));
    st.setProperty("--a-copy", copy.toFixed(3));
    s.forEach((v, i) => st.setProperty("--a-s" + (i + 1), (v * dim).toFixed(3)));
    s.forEach((v, i) => st.setProperty("--y-s" + (i + 1), ((1 - v) * 24).toFixed(1) + "px"));
    st.setProperty("--a-q", q.toFixed(3));
    st.setProperty("--x-q", ((1 - q) * 60).toFixed(1) + "px");
    st.setProperty("--ox", ox.toFixed(2) + "vw");
    st.setProperty("--sc", sc.toFixed(3));
    const obj = story.querySelector(".lx-obj");
    if (obj) obj.style.setProperty("--turn", ease(seg(p, .1, .9)).toFixed(3));
    story.classList.toggle("copy-off", copy < .05);                  // the faded headline's links leave the tab order
  }

  /* ---------- 2. the statement ---------- */
  const wh = document.querySelector("[data-wh]");
  let words = [];
  if (wh) {
    // wrap each word (text inside <strong> stays strong); spaces stay as plain text so lines break as before
    const wrap = node => {
      Array.from(node.childNodes).forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.nodeValue.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
            else { const w = document.createElement("span"); w.className = "w"; w.textContent = part; frag.appendChild(w); }
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) wrap(n);
      });
    };
    wrap(wh);
    words = Array.from(wh.querySelectorAll(".w"));
    wh.classList.add("wh-on");
    if (reduce) { words.forEach(w => w.classList.add("is-on")); }
  }
  let lit = -1;
  function paintWords() {
    if (!words.length || reduce) return;
    const r = wh.getBoundingClientRect(), vh = innerHeight;
    const start = vh * .85, end = vh * .45;
    const t = clamp((start - r.top) / Math.max(1, (start - end) + r.height), 0, 1);
    const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    const k = atEnd ? words.length : Math.round(t * words.length);
    if (k === lit) return;
    lit = k;
    words.forEach((w, i) => w.classList.toggle("is-on", i < k));
  }

  /* ---------- one frame per scroll ---------- */
  let raf = 0;
  const frame = () => { raf = 0; paintStory(); paintWords(); };
  const queue = () => { if (!raf) raf = requestAnimationFrame(frame); };
  setPin();
  if (pinMQ.addEventListener) pinMQ.addEventListener("change", () => { setPin(); queue(); });
  // "reduce motion" turned on: the story lets go and every part is simply there; turned off: it pins again
  const onMotion = () => { reduce = reduceMQ.matches; setPin(); lit = -1; if (reduce) words.forEach(w => w.classList.add("is-on")); queue(); };
  if (reduceMQ.addEventListener) reduceMQ.addEventListener("change", onMotion); else if (reduceMQ.addListener) reduceMQ.addListener(onMotion);
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  queue();
})();
