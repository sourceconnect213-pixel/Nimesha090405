/* HEXORA home page — what we make (styles: build.css).
   1. The five products round the H: they lean with the pointer, and the one you point at in the glass bar
      ("මට ඕන: App, Website…") steps forward.
   2. The build scene (section[data-build]): the scroll position runs one idea to a finished product.
      message typed → plan drawn → built (a light goes down the plan) → live. App / Website / System / Logo change
      the example; the step names jump to that moment. "Reduce motion" and very short windows: nothing is pinned,
      the finished product is simply there. The products are examples and say so. */
(function () {
  "use strict";
  const reduceMQ = matchMedia("(prefers-reduced-motion: reduce)");
  let reduce = reduceMQ.matches;   // updated at the end when the setting changes while the page is open
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), seg = (p, a, b) => clamp((p - a) / (b - a), 0, 1);

  /* ---------- 1. round the H ---------- */
  const story = document.querySelector("[data-story]"), ring = story && story.querySelector(".ob-ring");
  if (ring) {
    const KEY = { app: "app", web: "web", backend: "system", ai: "ai", design: "design", maint: "maint" };
    story.querySelectorAll(".lx-chip").forEach(a => {
      const k = KEY[(a.getAttribute("href") || "").split("#")[1]]; if (!k) return;
      const on = () => { story.dataset.hot = k; ring.querySelectorAll(".ob").forEach(o => o.classList.toggle("hot", o.dataset.ob === k)); };
      const off = () => { delete story.dataset.hot; ring.querySelectorAll(".hot").forEach(o => o.classList.remove("hot")); };
      a.addEventListener("pointerenter", e => { if (e.pointerType !== "touch") on(); }); a.addEventListener("pointerleave", off);
      a.addEventListener("focus", () => { if (a.matches(":focus-visible")) on(); }); a.addEventListener("blur", off);
    });
    if (!reduce && matchMedia("(hover: hover) and (pointer: fine)").matches) {
      let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
      const step = () => { x += (tx - x) * .09; y += (ty - y) * .09; ring.style.setProperty("--px", x.toFixed(3)); ring.style.setProperty("--py", y.toFixed(3)); raf = Math.abs(tx - x) + Math.abs(ty - y) > .004 ? requestAnimationFrame(step) : 0; };
      story.addEventListener("pointermove", e => { if (reduce) { tx = ty = 0; } else { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; } if (!raf) raf = requestAnimationFrame(step); }, { passive: true });   // "reduce motion" turned on later: they settle back
    }
    // out of sight: the small loops rest
    if ("IntersectionObserver" in window) new IntersectionObserver(es => story.classList.toggle("ob-rest", !es[0].isIntersecting)).observe(ring);
  }

  /* ---------- 2. the build scene ---------- */
  const bs = document.querySelector("[data-build]"), show = bs && bs.querySelector(".bs-show");
  if (!show) return;
  const bun = '<svg viewBox="0 0 60 44"><path d="M4 30C4 14 16 6 30 6s26 8 26 24c0 5-4 7-9 7H13c-5 0-9-2-9-7z" fill="#D9822B"/><path d="M9 25c2-9 11-14 21-14 6 0 11 1.6 15 4.500-9-1.500-27 0-36 9.500z" fill="#F2B05E"/></svg>';
  const cake = '<svg viewBox="0 0 60 44"><path d="M8 20h44v16a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" fill="#8B4A1F"/><path d="M8 20c0-5 4-8 9-8h26c5 0 9 3 9 8v3c-4 0-4 5-8 5s-4-5-8-5-4 5-8 5-4-5-8-5-4 5-8 5-4-5-4-5z" fill="#FFC9D6"/><circle cx="30" cy="8" r="5" fill="#E5394F"/></svg>';
  const loaf = '<svg viewBox="0 0 60 44"><path d="M5 17C5 9 13 7 30 7s25 2 25 10c0 4-3 6-4 6v13a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3V23c-1 0-4-2-4-6z" fill="#B9682A"/><path d="M12 17c0-4 6-5 18-5s18 1 18 5c0 3-3 3-3 6v11H15V23c0-3-3-3-3-6z" fill="#F6CE94"/></svg>';
  const roll = '<svg viewBox="0 0 60 44"><path d="M4 32c4-16 14-24 26-24s22 8 26 24c-6 3-10 0-12-3-4 4-8 5-14 5s-10-1-14-5c-2 3-6 6-12 3z" fill="#E2993F"/><path d="M22 10l3 22M38 10l-3 22M12 20l6 9M48 20l-6 9" stroke="#A8601E" stroke-width="2.500" stroke-linecap="round" fill="none"/></svg>';
  const mark = (a, b) => '<svg viewBox="0 0 100 90"><path d="M50 6c-9 11-24 17-24 34 0 6 2 11 5 14-9-2-17-10-19-21C4 60 20 84 50 84s46-24 38-51c-2 11-10 19-19 21 3-3 5-8 5-14C74 23 59 17 50 6z" fill="' + a + '"/><path d="M50 34c-4 6-10 10-10 18a10 10 0 0 0 20 0c0-8-6-12-10-18z" fill="' + b + '"/></svg>';
  const it = (s, n, p, i) => '<div class="m-it" data-b style="--i:' + i + '">' + s + "<span>" + n + "</span><small>" + p + "</small></div>";
  const bar = '<div class="m-row m-bar"><s></s><s></s><s></s><em>yourbusiness.lk</em></div>';
  const T = {
    app: { say: "මට bakery එකකට orders ගන්න app එකක් ඕන", cta: "App packages බලන්න", href: "packages.html#app",
      tags: [["Test version එක ready", "ඔයාගේ phone එකෙන්ම බලන්න"], ["අලුත් order එකක්", "තේ පාන් 6ක්"], ["App එක live", "ඔයාගේ නමින්"]],
      html: '<div class="m m-app"><div class="hd m-row m-sp" data-b style="--i:0"><b>ඔයාගේ Bakery</b><svg viewBox="0 0 24 24" width="1.6em" fill="none" stroke="#fff" stroke-width="2"><path d="M3 4h2l2.400 11h10l2-8H6"/><circle cx="9" cy="20" r="1.500"/><circle cx="16" cy="20" r="1.500"/></svg></div>' +
        '<div class="bn m-row m-sp" data-b style="--i:1"><div><b>උණු උණු පාන්</b>හවස 4ට ready</div>' + loaf + "</div>" +
        '<div class="m-gr">' + it(bun, "Bun", "රු. 80", 2) + it(cake, "Cake", "රු. 450", 3) + it(loaf, "පාන්", "රු. 160", 4) + it(roll, "කිඹුලා", "රු. 100", 5) + "</div>" +
        '<div class="bt" data-b style="--i:6"><span>Order කරන්න</span></div></div>' },
    web: { say: "Google එකෙන් හොයාගන්න පුළුවන් website එකක් ඕන", cta: "Website packages බලන්න", href: "packages.html#web",
      tags: [["Site එක live", "ඔයාගේ domain එකෙන්"], ["අලුත් message එකක්", "“Cake එකක් order කරන්න ඕන”"], ["Phone එකටත් හරියටම", "හැම screen එකකටම"]],
      html: '<div class="m m-web">' + bar + '<div class="nv m-row m-sp" data-b style="--i:0"><b>ඔයාගේ Bakery</b><div class="m-row"><span>Menu</span><span>අපි ගැන</span><span>Contact</span></div></div>' +
        '<div class="hr m-row m-sp" data-b style="--i:1"><div><b>හැමදාම උදේ<br>අලුත් පාන්</b><span class="m-pill">Order කරන්න</span></div>' + loaf + "</div>" +
        '<div class="cs">' + it(bun, "Bun", "රු. 80", 2) + it(cake, "Cake", "රු. 450", 4) + it(roll, "කිඹුලා", "රු. 100", 5) + "</div></div>" },
    system: { say: "Orders, stock, staff ඔක්කොම එක තැනකින් බලන්න ඕන", cta: "System packages බලන්න", href: "packages.html#backend",
      tags: [["System එක live", "ඕන තැනක ඉඳන් බලන්න"], ["Stock අඩුයි", "පාන් පිටි 5kg"], ["අද report එක ready", "Excel එකටත් ගන්න පුළුවන්"]],
      html: '<div class="m m-sys"><div class="sd" data-b style="--i:0"><span class="a">Dashboard</span><span>Orders</span><span>Stock</span><span>Staff</span><span>Reports</span></div><div class="mn m-grow">' +
        '<div class="m-kp"><div data-b style="--i:1"><small>අද orders</small><b>42</b></div><div data-b style="--i:2"><small>අද sales</small><b>රු. 38,500</b></div><div data-b style="--i:3"><small>Staff</small><b>6</b></div></div>' +
        '<div class="m-ch" data-b style="--i:4">' + [38, 55, 46, 70, 62, 94, 80].map(h => '<i style="--h:' + h + '"></i>').join("") + "</div>" +
        '<div class="m-tr"><div class="m-row m-sp" data-b style="--i:5"><span>#1042 · Birthday cake</span><em>Ready</em></div><div class="m-row m-sp" data-b style="--i:6"><span>#1043 · Bun 20ක්</span><em>Ready</em></div></div></div></div>' },
    design: { say: "Bakery එකට, බැලුවම මතක හිටින logo එකක් ඕන", cta: "Design prices බලන්න", href: "packages.html#design",
      tags: [["Files ready", "SVG · PNG · PDF"], ["Print කරන්නත් හරි", "Board, bag, card"], ["Facebook එකටත්", "එකම පෙනුම"]],
      html: '<div class="m m-logo"><div class="g1" data-b style="--i:0">' + mark("#D9822B", "#8B4A1F") + "<b>ඔයාගේ Bakery</b></div>" +
        '<div class="g2" data-b style="--i:2">' + mark("#FFE7C7", "#D9822B") + '</div><div class="g3" data-b style="--i:4">' + mark("#5A2E08", "#D9822B") + "</div>" +
        '<div class="g4" data-b style="--i:6"><i style="background:#5A2E08"></i><i style="background:#D9822B"></i><i style="background:#F2B05E"></i><i style="background:#FFE7C7"></i></div></div>' }
  };
  let kind = "app", marks = [], lastN = -1;
  const go = bs.querySelector(".bs-go"), lis = Array.from(bs.querySelectorAll(".bs-steps li"));
  function draw(k, swap) {
    const t = T[k]; kind = k; lastN = -1;
    show.innerHTML = '<span class="bs-glow"></span><div class="bs-say">' + Array.from((window.HXT ? HXT(t.say) : t.say).split(/(\s+)/)).map(w => /\s/.test(w) ? w : "<u>" + w + "</u>").join("") + "</div>" +
      '<div class="bs-dev k-' + k + '"><div class="bs-frame"><div class="bs-layer bs-wire">' + t.html + '</div><div class="bs-layer bs-done">' + t.html + '</div><span class="bs-scan"></span></div>' +
      t.tags.map((g, i) => '<div class="bs-tag t' + (i + 1) + '"><i></i><span>' + g[0] + "<small>" + g[1] + "</small></span></div>").join("") + '</div><span class="bs-ex">උදාහරණයක්</span>';
    marks = Array.from(show.querySelectorAll(".bs-say u"));
    go.textContent = t.cta; go.href = t.href;
    bs.querySelectorAll("[data-bt]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.bt === k)));
    if (swap) { show.classList.remove("swap"); void show.offsetWidth; show.classList.add("swap"); }
    paint();
  }

  let pinned = false;
  const CUT = [0, .22, .44, .8, 1], AT = [.17, .4, .66, .95];   // where each step starts · where a tap on it goes
  const hh = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hh")) || 0;
  const room = () => { const r = bs.getBoundingClientRect(), s = bs.firstElementChild.offsetHeight; return { top: r.top - hh(), run: Math.max(1, r.height - s) }; };
  function setPin() { pinned = !reduce && innerHeight >= 540; bs.classList.toggle("is-pinned", pinned);
    if (pinned && show.clientHeight < 200) { pinned = false; bs.classList.remove("is-pinned"); }   // a very small phone: no room, the finished product in the normal page
     if (!pinned) { bs.style.cssText = ""; lis.forEach(l => { l.classList.add("on"); l.style.removeProperty("--k"); }); marks.forEach(u => u.classList.add("on")); } }
  function paint() {
    if (!pinned) { marks.forEach(u => u.classList.add("on")); return; }
    const m = room(), p = clamp(-m.top / m.run, 0, 1);
    const n = Math.round(seg(clamp(-m.top + innerHeight * .35, 0, 1e6) / (m.run + innerHeight * .35), 0, .27) * marks.length);
    if (n !== lastN) { lastN = n; marks.forEach((u, i) => u.classList.toggle("on", i < n)); }
    const st = bs.style;
    st.setProperty("--wire", seg(p, .2, .42).toFixed(4)); st.setProperty("--fill", seg(p, .46, .78).toFixed(4)); st.setProperty("--live", seg(p, .8, .95).toFixed(4));
    lis.forEach((l, i) => { const on = p >= CUT[i] && (p < CUT[i + 1] || i === 3); if (l.classList.contains("on") !== on) l.classList.toggle("on", on); l.classList.toggle("done", p >= CUT[i + 1]); l.style.setProperty("--k", seg(p, CUT[i], CUT[i + 1]).toFixed(3)); });
  }
  bs.addEventListener("click", e => {
    const t = e.target.closest("[data-bt]"), s = e.target.closest("[data-bs]");
    if (t && t.dataset.bt !== kind) draw(t.dataset.bt, true);
    if (s && pinned) { const m = room(); scrollTo({ top: scrollY + m.top + m.run * AT[+s.dataset.bs], behavior: "smooth" }); }
  });
  let raf = 0, near = true;
  const queue = () => { if (near && !raf) raf = requestAnimationFrame(() => { raf = 0; paint(); }); };
  if ("IntersectionObserver" in window) new IntersectionObserver(es => { near = es[0].isIntersecting; if (near) queue(); else paint(); }, { rootMargin: "40% 0px" }).observe(bs);
  setPin(); draw("app");
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", () => { setPin(); near = true; queue(); });
  // "reduce motion" turned on: the scene lets go and shows the finished product; turned off: it pins again
  const onMotion = () => { reduce = reduceMQ.matches; setPin(); near = true; queue(); };
  if (reduceMQ.addEventListener) reduceMQ.addEventListener("change", onMotion); else if (reduceMQ.addListener) reduceMQ.addListener(onMotion);
})();
