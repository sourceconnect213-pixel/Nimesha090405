/* HEXORA — navigation: the menu, anchor links, the current page / section, back to top, and who is logged in.
   This file is loaded straight from each page (not through boot.js), so the menu works the moment the page shows,
   even when Firebase is slow and the other page scripts are still waiting.
   Pieces:
   • Phone menu: a drawer under the header with a dim backdrop, page scroll locked behind it. It closes with a tap
     outside, Escape, a link, the Tab key leaving it, a bigger screen, or Back / Forward.
   • Links to a part of a page (#pricing …) land with the section just under the header, and are put right again
     once the page has finished building (the lists are built by script) unless the visitor has already scrolled.
   • Short addresses for the pricing tabs and the packages: index.html#pricing-web, #pricing-design, #pkg-firebase.
   • The menu shows the page you are on; on the home page it also follows the section you are reading.
   • A "back to top" button on long pages. • The header follows the login (also in other tabs) without a reload. */
(function () {
  "use strict";
  const root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const phone = window.matchMedia("(max-width: 900px)");
  const header = $(".site-header"), btn = $(".menu-btn");
  const behavior = smooth => (smooth && !reduce ? "smooth" : "instant");
  // scrollTo that also works in an older browser that does not know the "instant" option
  const go = (top, smooth) => { try { window.scrollTo({ top: top, behavior: behavior(smooth) }); } catch (e) { window.scrollTo(0, top); } };

  /* ---------- preloader (only on the first page of a visit) ----------
     Visible for at least 0.7 s counted from the start of the page load, and gone as soon as the page has loaded, never later than
     1.8 s. It must not wait for Firebase or any other script (the page content is already in the HTML). */
  const loader = $(".loader");
  if (window.HXGo && (!loader || root.classList.contains("no-loader"))) window.HXGo();   // no splash: the entrance starts now
  if (loader) {
    const finish = () => { loader.classList.add("done"); if (window.HXGo) window.HXGo(); try { sessionStorage.setItem("hx_seen", "1"); } catch (e) { /* storage blocked */ } };
    const hide = () => setTimeout(finish, Math.max(0, 700 - performance.now()));
    if (document.readyState === "complete") hide(); else window.addEventListener("load", hide, { once: true });
    setTimeout(finish, Math.max(0, 1800 - performance.now()));
  }

  /* ---------- who is logged in (the header must not flash "Login" for a customer) ---------- */
  function applyAuth() {
    let cu = null;
    try { cu = JSON.parse(localStorage.getItem("hx_customer_v1")); } catch (e) { cu = null; }
    const on = !!(cu && cu.uid);
    root.classList.toggle("auth-in", on);
    $$("[data-auth-out]").forEach(el => { el.hidden = on; });
    $$("[data-auth-in]").forEach(el => { el.hidden = !on; });
    $$("[data-user-name]").forEach(el => { el.textContent = (cu && cu.name) || ""; });
    return on;
  }
  applyAuth();
  window.addEventListener("hx:auth", applyAuth);
  window.addEventListener("storage", e => { if (e.key === "hx_customer_v1") applyAuth(); });   // logged in or out in another tab

  /* ---------- header: shadow after scrolling, its height for the page styles ---------- */
  const syncHead = () => {
    if (!header) return;
    root.style.setProperty("--hh", Math.round(header.getBoundingClientRect().height) + "px");
    header.classList.toggle("scrolled", window.scrollY > 12);
  };
  syncHead();
  if (header && "ResizeObserver" in window) new ResizeObserver(syncHead).observe(header);

  /* ---------- the menu link of the page you are on ---------- */
  (function () {
    const here = location.pathname.split("/").pop() || "index.html";
    $$(".nav-links a[href], .hx-links a[href]").forEach(a => {
      const h = a.getAttribute("href");
      if (h.indexOf("#") === -1 && h.split("?")[0] === here && !a.classList.contains("nav-cta") && !a.classList.contains("nav-reg")) a.setAttribute("aria-current", "page");
    });
  })();

  /* ---------- the white pill under the current header link; it follows the pointer and comes back ----------
     The pointer's x position picks the link (so fast moves and the gaps between links never lose it), the
     open Services menu keeps the pill only while the pointer is not on another link, and leaving the bar
     sends it back to the page you are on. */
  (function () {
    const ul = document.querySelector(".hx-links"); if (!ul) return;
    const ind = document.createElement("span"); ind.className = "hx-ind"; ind.setAttribute("aria-hidden", "true"); ul.appendChild(ind);
    const items = () => Array.from(ul.querySelectorAll(":scope > li > a, :scope > li > .nav-svc-btn"));
    const home = () => items().find(a => a.getAttribute("aria-current") === "page") || null;
    let held = null, hovered = null, shown = null, raf = 0, lastX = 0, lastY = 0;
    function put(el, instant) {
      items().forEach(a => a.classList.toggle("pill-on", a === el));
      ul.dataset.pill = el ? "1" : "";
      if (!el || !el.offsetWidth) { ind.classList.remove("on"); shown = null; return; }
      const x = el.getBoundingClientRect().left - ul.getBoundingClientRect().left - ul.clientLeft;   // the links sit in their own <li>, so offsetLeft would be 0
      if (instant || !shown) ind.style.transition = "none";
      // a short stretch while it travels, so the move reads as one glide
      if (shown && shown !== el && !instant) { ind.classList.remove("go"); void ind.offsetWidth; ind.classList.add("go"); }
      ind.style.width = el.offsetWidth + "px";
      ind.style.transform = "translateX(" + x + "px)";
      ind.classList.add("on");
      if (instant || !shown) { void ind.offsetWidth; ind.style.transition = ""; }
      shown = el;
    }
    const rest = () => { const el = hovered || held || home(); if (el !== shown) put(el); };
    // which link is under the pointer: the one whose box holds x, or the nearest one along the bar
    function pick() {
      raf = 0;
      const list = items(); if (!list.length) return;
      const bar = ul.getBoundingClientRect();
      if (lastY > bar.bottom + 2) return;          // inside the open Services menu: keep what is shown
      let best = null, dist = Infinity;
      list.forEach(a => { const r = a.getBoundingClientRect(); if (!r.width) return; const d = lastX < r.left ? r.left - lastX : lastX > r.right ? lastX - r.right : 0; if (d < dist) { dist = d; best = a; } });
      if (best && best !== hovered) { hovered = best; put(best); }
    }
    ul.addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; lastX = e.clientX; lastY = e.clientY; if (!raf) raf = requestAnimationFrame(pick); });
    ul.addEventListener("pointerleave", e => { if (e.pointerType && e.pointerType !== "mouse") return; if (raf) { cancelAnimationFrame(raf); raf = 0; } hovered = null; rest(); });
    items().forEach(a => a.addEventListener("focus", () => { hovered = a; put(a); }));
    ul.addEventListener("focusout", () => setTimeout(() => { if (!ul.contains(document.activeElement)) { hovered = null; rest(); } }, 0));
    ind.addEventListener("animationend", () => ind.classList.remove("go"));
    // the Services button keeps the pill while its menu is open (unless the pointer is on another link)
    const sb = ul.querySelector(".nav-svc-btn");
    if (sb && window.MutationObserver) new MutationObserver(() => { held = sb.getAttribute("aria-expanded") === "true" ? sb : null; rest(); }).observe(sb, { attributes: true, attributeFilter: ["aria-expanded"] });
    const first = () => { const el = hovered || held || home(); shown = null; put(el, true); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(first); else first();
    window.addEventListener("load", first);
    window.addEventListener("resize", first);
  })();

  /* ---------- Services menu: every service, grouped by category (built from the same list the admin panel edits) ---------- */
  const svcBtn = $(".nav-svc-btn"), svcBoxes = $$("[data-nav-services]"), svcBox = svcBoxes[0];
  const escH = t => String(t == null ? "" : t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const SHAPES = /^(?:\s*<(?:path|circle|rect|line|polyline|polygon|ellipse)(?:\s+(?!on|href|xlink)[a-z-]+="[^"<>]*")*\s*\/?>)*\s*$/i;
  function fillServices() {
    const S = window.HX_SERVICES;
    if (!svcBox || !S || !Array.isArray(S.list) || !S.categories) return;
    const cur = new URLSearchParams(location.search).get("s");
    const html = Object.keys(S.categories).map(k => {
      const items = S.list.filter(x => x.cat === k);
      if (!items.length) return "";
      return '<div class="nsp-col"><span class="nsp-h">' + escH(S.categories[k].label) + "</span><ul>" + items.map(x =>
        '<li><a href="service.html?s=' + encodeURIComponent(x.slug) + '"' + (x.slug === cur ? ' aria-current="page"' : "") + '><svg viewBox="0 0 24 24" aria-hidden="true">' + (SHAPES.test(x.icon || "") ? x.icon : "") + "</svg><span class=\"nsp-t\"><b>" + escH(x.name) + "</b><small>" + escH(x.short || "") + "</small></span></a></li>").join("") + "</ul></div>";
    }).join("");
    svcBoxes.forEach(box => {
      box.innerHTML = html;
      $$("a", box).forEach(a => a.addEventListener("click", () => { setSvc(false); setMenu(false); setSheet(false); }));
    });
  }

  /* ---------- phone: the dock at the bottom and the Services sheet that slides up from it ---------- */
  const sheet = $("#hx-sheet"), dockSvc = $(".hx-dock-svc");
  let sheetBack = null;
  function setSheet(open) {
    if (!sheet || !dockSvc) return;
    if (open === !sheet.hidden && !sheet.classList.contains("closing")) return;
    dockSvc.setAttribute("aria-expanded", String(!!open));
    root.classList.toggle("menu-lock", !!open);
    if (open) {
      sheetBack = document.activeElement;
      sheet.hidden = false; sheet.classList.remove("closing");
      requestAnimationFrame(() => sheet.classList.add("open"));
      const first = $(".hx-sheet-x", sheet); if (first) first.focus({ preventScroll: true });
    } else {
      sheet.classList.remove("open"); sheet.classList.add("closing");
      setTimeout(() => { if (sheet.classList.contains("closing")) { sheet.hidden = true; sheet.classList.remove("closing"); } }, reduce ? 0 : 320);
      if (sheetBack && sheetBack.focus) sheetBack.focus({ preventScroll: true });
    }
  }
  if (sheet && dockSvc) {
    dockSvc.addEventListener("click", () => setSheet(sheet.hidden));
    $$("[data-sheet-close]", sheet).forEach(b => b.addEventListener("click", () => setSheet(false)));
    document.addEventListener("keydown", e => {
      if (sheet.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); setSheet(false); }
      if (e.key === "Tab") {   // keep the keyboard inside the open sheet
        const f = $$("a[href], button:not([disabled])", $(".hx-sheet-card", sheet)).filter(x => x.offsetParent !== null);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
    // a drag down on the sheet closes it
    let y0 = null;
    const card = $(".hx-sheet-card", sheet);
    card.addEventListener("touchstart", e => { y0 = card.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
    card.addEventListener("touchend", e => { if (y0 != null && e.changedTouches[0].clientY - y0 > 70) setSheet(false); y0 = null; }, { passive: true });
    window.addEventListener("pageshow", e => { if (e.persisted) setSheet(false); });
    const wide = () => { if (!phone.matches) setSheet(false); };
    if (phone.addEventListener) phone.addEventListener("change", wide);
  }
  function setSvc(open) {
    if (!svcBtn) return;
    svcBtn.setAttribute("aria-expanded", String(!!open));
    svcBtn.parentElement.classList.toggle("open", !!open);
  }
  if (svcBtn) {
    fillServices();
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fillServices);
    window.addEventListener("hx:ready", fillServices);   // the copy saved from the admin panel
    const li = svcBtn.parentElement;
    const hoverable = window.matchMedia("(hover: hover) and (min-width: 901px)");
    // with a mouse the menu is already open from pointing at it: the click keeps it open (it used to close it); keys and touch toggle
    svcBtn.addEventListener("click", e => setSvc((hoverable.matches && e.detail > 0) || svcBtn.getAttribute("aria-expanded") !== "true"));
    let t = 0;
    li.addEventListener("mouseenter", () => { if (hoverable.matches) { clearTimeout(t); setSvc(true); } });
    li.addEventListener("mouseleave", () => { if (hoverable.matches) t = setTimeout(() => setSvc(false), 160); });
    document.addEventListener("pointerdown", e => { if (!phone.matches && !li.contains(e.target)) setSvc(false); });
    li.addEventListener("focusout", () => setTimeout(() => { if (!phone.matches && !li.contains(document.activeElement)) setSvc(false); }, 0));
    document.addEventListener("keydown", e => { if (e.key === "Escape" && svcBtn.getAttribute("aria-expanded") === "true" && !phone.matches) { setSvc(false); svcBtn.focus(); } });
  }

  /* ---------- phone menu ---------- */
  let backdrop = null;
  const isOpen = () => !!header && header.classList.contains("menu-open");
  function setMenu(open, giveFocusBack) {
    if (!header || !btn) return;
    open = !!open && phone.matches;
    header.classList.toggle("menu-open", open);
    root.classList.toggle("menu-lock", open);
    btn.setAttribute("aria-expanded", String(open));
    btn.setAttribute("aria-label", open ? "Menu එක වහන්න" : "Menu එක අරින්න");
    if (backdrop) backdrop.hidden = !open;
    if (svcBtn) setSvc(false);   // the phone menu opens with the services folded: one tap shows them
    if (!open && giveFocusBack) btn.focus({ preventScroll: true });
  }
  if (header && btn) {
    backdrop = document.createElement("div");
    backdrop.className = "nav-backdrop"; backdrop.hidden = true; backdrop.setAttribute("aria-hidden", "true");
    document.body.appendChild(backdrop);
    backdrop.addEventListener("click", () => setMenu(false, true));
    btn.addEventListener("click", () => setMenu(!isOpen()));
    $$(".nav-links a").forEach(a => a.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", e => { if (e.key === "Escape" && isOpen()) { e.preventDefault(); setMenu(false, true); } });
    document.addEventListener("pointerdown", e => { if (isOpen() && !header.contains(e.target)) setMenu(false); });
    header.addEventListener("focusout", () => setTimeout(() => { if (isOpen() && !header.contains(document.activeElement)) setMenu(false); }, 0));   // Tab moved on
    const leave = () => { if (!phone.matches) setMenu(false); };   // turned the phone sideways / bigger window
    if (phone.addEventListener) phone.addEventListener("change", leave); else if (phone.addListener) phone.addListener(leave);
    window.addEventListener("pageshow", e => { if (e.persisted) { setMenu(false); applyAuth(); } });   // Back to a remembered page
    window.addEventListener("hashchange", () => setMenu(false));
  }

  /* ---------- links to a part of a page ---------- */
  const idOf = hash => { try { return decodeURIComponent((hash || "").replace(/^#/, "")); } catch (e) { return ""; } };
  // returns the element to bring into view; the short addresses select their tab / package first
  function target(hash, select) {
    const id = idOf(hash);
    if (!id) return null;
    let m = id.match(/^pricing-(app|web|backend|ai|maint|design)$/);
    if (m) { const t = $("#pt-" + m[1]); if (t) { if (select && t.getAttribute("aria-selected") !== "true") t.click(); return t.closest("section[id]") || t; } return null; }
    m = id.match(/^pkg-([\w-]+)$/);
    if (m) { const r = $("#rung-" + m[1]); if (r) { if (select && r.getAttribute("aria-selected") !== "true") r.click(); return r.closest("section[id]") || r; } return null; }
    return document.getElementById(id);
  }
  const isAlias = hash => /^#?(pricing-(app|web|backend|ai|maint|design)|pkg-[\w-]+)$/.test(hash || "");
  const marginOf = el => parseFloat(getComputedStyle(el).scrollMarginTop) || ((header ? header.getBoundingClientRect().height : 0) + 12);
  function bring(el, smooth) {
    const top = el.getBoundingClientRect().top + window.scrollY - marginOf(el);
    go(Math.max(0, top), smooth);
  }
  // the page grows while its lists are built: until the visitor scrolls or goes to another link, keep the linked section where it belongs
  let touched = false;
  const settleUntil = Date.now() + 3000;
  ["wheel", "touchstart", "keydown", "pointerdown"].forEach(ev => window.addEventListener(ev, () => { touched = true; }, { passive: true, once: true }));
  window.addEventListener("hashchange", () => {
    touched = true;   // a new link was followed on purpose: the browser (or the line below, for the short addresses) takes it from here
    if (isAlias(location.hash)) { const el = target(location.hash, true); if (el) bring(el, true); }
  });
  function settle() {
    if (touched || !location.hash || Date.now() > settleUntil) return;
    const el = target(location.hash, true);
    if (!el) return;
    const d = el.getBoundingClientRect().top - marginOf(el);
    if (Math.abs(d) > 4) go(window.scrollY + d, false);
    spy();
  }
  [0, 300, 900, 2000].forEach(t => setTimeout(settle, t));
  window.addEventListener("load", settle);
  window.addEventListener("hx:ready", settle);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(settle);

  // the short addresses follow what the visitor picks (shareable, and a refresh keeps it), without adding history entries
  document.addEventListener("click", e => {
    const tab = e.target.closest("#pricing .tabs-bar [role='tab']"), rung = e.target.closest(".rung");
    let h = "";
    if (tab && /^pt-(app|web|design)$/.test(tab.id)) h = "#pricing-" + tab.id.slice(3);
    else if (rung && /^rung-[\w-]+$/.test(rung.id)) h = "#pkg-" + rung.id.slice(5);
    if (h && history.replaceState) { try { history.replaceState(null, "", location.pathname + location.search + h); } catch (err) { /* file:// */ } }
  });

  // the logo on the page you are already on goes back to the top, instead of doing nothing
  const brand = $(".brand");
  if (brand) brand.addEventListener("click", e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    let same = false;
    try { const u = new URL(brand.href, location.href); same = u.pathname === location.pathname && u.search === location.search; } catch (err) { same = false; }
    if (!same) return;
    e.preventDefault(); setMenu(false);
    go(0, true);
    if (location.hash && history.replaceState) { try { history.replaceState(null, "", location.pathname + location.search); } catch (err) { /* file:// */ } }
  });

  /* ---------- which section of the home page you are reading ---------- */
  const spyLinks = $$('.nav-links a[href^="#"]');
  const spySecs = spyLinks.map(a => $(a.getAttribute("href"))).filter(Boolean);
  function spy() {
    if (!spySecs.length) return;
    const line = window.innerHeight * 0.38, bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
    let cur = null;
    spySecs.forEach(s => { if (s.getBoundingClientRect().top <= line) cur = s; });
    if (bottom && !cur) cur = spySecs[spySecs.length - 1];
    spyLinks.forEach(a => {
      if (cur && a.getAttribute("href") === "#" + cur.id) a.setAttribute("aria-current", "location"); else if (a.getAttribute("aria-current") === "location") a.removeAttribute("aria-current");
    });
  }

  /* ---------- Sinhala is never letter-spaced ----------
     The small caps-style labels (eyebrows, times, price captions, badges) are tracked out for Latin letters, but tracking pulls
     Sinhala's joined letters apart. A label that contains Sinhala gets class "si" (letter-spacing: 0). Runs again for content built later. */
  const SI = /[\u0D80-\u0DFF]/, LABELS = ".eyebrow, .picker-cap, .tl-time, .price-from, .badge, .pkg-badge, .rung-badge, .est-label, .foot-h, .svc-label, .video-tag, .chip, .rate-pill, .tags span, .ad-pill, .stepper li, .crumbs li, .crumbs a, .est-total, .est-label, .cat-tab, .tab small, .pk-meta, .price-usd";
  const tagSi = () => $$(LABELS).forEach(el => { const on = SI.test(el.textContent); if (el.classList.contains("si") !== on) el.classList.toggle("si", on); });
  tagSi();
  window.addEventListener("hx:ready", tagSi);
  if ("MutationObserver" in window) {
    let q = 0;
    new MutationObserver(() => { if (!q) q = setTimeout(() => { q = 0; tagSi(); }, 250); }).observe(document.body, { childList: true, subtree: true });
  }

  /* ---------- back to top ---------- */
  const up = document.createElement("button");
  up.type = "button"; up.className = "to-top"; up.setAttribute("aria-label", "පිටුවේ උඩට යන්න");
  up.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  document.body.appendChild(up);
  up.addEventListener("click", () => { go(0, true); });

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      syncHead(); spy();
      up.classList.toggle("show", window.scrollY > window.innerHeight * 1.2);
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();
})();
