/* HEXORA — language (සිංහල / English) and a clean first paint. Runs in <head>, before the page is drawn.
   1. Language: the site is written in Sinhala. In English mode every text is swapped, before it is painted, with its
      English text from assets/js/lang-en.js (key = the Sinhala text as shown; numbers are written # there).
      It covers what the scripts draw later too. A text without an English version stays in Sinhala.
      The choice is kept in this browser (hx_lang); a link with ?lang=en or ?lang=si sets it.
      The admin panel's page editor always works on the Sinhala texts.
   2. First paint: the home page's pinned scenes get their computer layout at once (no jump when story.js arrives), and
      the entrance waits (html.hx-wait) until the splash lifts, so it is seen. nav.js lifts it; 3 s is the safety net. */
(function () {
  "use strict";
  var KEY = "hx_lang", root = document.documentElement, SI = /[\u0D80-\u0DFF]/, q = "";
  var editing = /[?&]hxedit=1(&|$)/.test(location.search);
  try { q = new URLSearchParams(location.search).get("lang") || ""; if ((q === "en" || q === "si") && !editing) { if (q === "en") localStorage.setItem(KEY, "en"); else localStorage.removeItem(KEY); } } catch (e) { /* storage blocked: this page only */ }
  var saved = ""; try { saved = localStorage.getItem(KEY) || ""; } catch (e) { saved = ""; }
  var en = !editing && (q === "en" || (q !== "si" && saved === "en"));
  root.lang = en ? "en" : "si-LK"; root.setAttribute("data-lang", en ? "en" : "si");

  /* ---------- first paint ---------- */
  var mm = function (s) { return !!(window.matchMedia && matchMedia(s).matches); }, still = mm("(prefers-reduced-motion: reduce)");
  root.classList.add("hx-wait");
  var goNow = function () { if (!root.classList.contains("hx-wait")) return; root.classList.remove("hx-wait"); try { window.dispatchEvent(new Event("hx:go")); } catch (e) { /* old browser */ } };
  setTimeout(goNow, 3000);
  window.HXGo = goNow;
  function pins() {
    var s = document.querySelector("[data-story]:not([data-pin])"), b = document.querySelector("[data-build]:not([data-pin])");
    if (s) { s.setAttribute("data-pin", ""); if (!still && mm("(min-width: 1025px) and (min-height: 640px)")) s.classList.add("is-pinned"); }
    if (b) { b.setAttribute("data-pin", ""); if (!still && innerHeight >= 540) b.classList.add("is-pinned"); }
  }

  /* ---------- the words ---------- */
  var ATTRS = ["placeholder", "aria-label", "title", "alt", "content"], miss = {};
  var NUM = /\d(?:[\d,.]*\d)?/g;
  var ONE = /(^|[^\d.,–-] ?|^)1 ((?:access |admin |data |upload |update |small |free |working |editing |viewing |existing )?)(days|weeks|months|screens|sections|pages|languages|revisions|reports|tasks|variations|tools|items|changes|fixes|levels|minutes|hours|seconds|problems|templates|types|connections|products|services|concepts|packages|questions|rounds|places)\b/g;
  function one(s) { return s.replace(ONE, function (_, a, b, w) { return a + "1 " + b + (w === "fixes" ? "fix" : w.slice(0, -1)); }); }
  function find(k) {
    var D = window.HX_EN || {}, has = Object.prototype.hasOwnProperty, i, m;
    if (has.call(D, k)) return D[k];
    var n = k.match(NUM);
    if (n) { var t = k.replace(NUM, "#"); if (has.call(D, t)) { i = 0; return one(D[t].replace(/#(\d)?/g, function (_, d) { return n[d ? d - 1 : i++] || ""; })); } }
    var R = window.HX_EN_RULES || [];
    for (i = 0; i < R.length; i++) if ((m = k.match(R[i][0]))) return R[i][1].replace(/\$(\d)/g, function (_, d) { return T(m[d] || ""); });
    return null;
  }
  function T(s) {
    if (!en || !s || !SI.test(s)) return s;
    if (/\n/.test(s) && /^\s*\*?(Hi Hexora|HEXORA)/.test(s)) return s.split("\n").map(T).join("\n");   // a WhatsApp / e-mail message: line by line
    var k = s.replace(/\s+/g, " ").trim(), v = find(k);
    if (v === null && / · /.test(k)) {   // a line made of parts
      var p = k.split(" · "), o = p.map(function (x) { return SI.test(x) ? find(x) : x; });
      if (o.indexOf(null) < 0) v = o.join(" · ");
    }
    if (v === null && /\n/.test(s.trim())) return s.split("\n").map(T).join("\n");   // a message of several lines (WhatsApp, an order)
    if (v === null) { miss[k] = 1; return s; }
    return (/^[.,;:?!)]/.test(v) ? "" : s.match(/^\s*/)[0]) + v + s.match(/\s*$/)[0];
  }
  window.HXLang = { get: function () { return en ? "en" : "si"; }, t: T, missing: function () { return Object.keys(miss); } };
  window.HXT = T;

  function text(n) {
    var v = n.nodeValue; if (!SI.test(v)) return;
    var p = n.parentNode; if (p && /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName)) return;
    if (p && p.closest && p.closest("[data-as-written],.lg")) return;   // words somebody typed: never touched
    var t = T(v); if (t !== v) n.nodeValue = t;
  }
  function attrs(el) { if (el.closest && el.closest("[data-as-written],.lg")) return; for (var i = 0; i < ATTRS.length; i++) { var v = el.getAttribute(ATTRS[i]); if (v && SI.test(v)) { var t = T(v); if (t !== v) el.setAttribute(ATTRS[i], t); } } }
  function tree(n) {
    if (n.nodeType === 3) return text(n);
    if (n.nodeType !== 1) return;
    attrs(n);
    var w = document.createTreeWalker(n, 5), x;   // elements and texts
    while ((x = w.nextNode())) if (x.nodeType === 3) text(x); else attrs(x);
  }
  if (en) {
    var me = document.currentScript, src = (me && me.src) || "assets/js/lang.js";
    // written into the page on purpose: the words must be here before the first text is parsed
    document.write('<script src="' + src.replace(/lang\.js/, "lang-en.js").replace(/"/g, "") + '"><\/script>');
  }
  if (window.MutationObserver) {
    var mo = new MutationObserver(function (ms) {
      if (en) ms.forEach(function (m) {
        if (m.type === "childList") m.addedNodes.forEach(tree); else if (m.type === "characterData") text(m.target); else attrs(m.target);
      });
      if (document.readyState === "loading") pins();
    });
    mo.observe(root, en ? { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS } : { childList: true, subtree: true });
    document.addEventListener("DOMContentLoaded", function () { pins(); if (en) tree(root); else mo.disconnect(); });
  }

  /* ---------- the switch in the header ---------- */
  function build() {
    var nav = document.querySelector(".hx-nav"), end = nav && nav.querySelector(".hx-end");
    if (!end || nav.querySelector(".lg")) return;
    var d = document.createElement("div");
    d.className = "lg"; d.setAttribute("role", "group"); d.setAttribute("aria-label", "Language / භාෂාව"); d.setAttribute("data-no-edit", "");
    d.innerHTML = '<button type="button" lang="si" data-lg="si" aria-pressed="' + !en + '" title="සිංහල">සිං<span class="lg-more">හල</span></button><button type="button" lang="en" data-lg="en" aria-pressed="' + en + '" title="English">EN</button>';
    nav.insertBefore(d, end);
    d.addEventListener("click", function (e) {
      var b = e.target.closest("[data-lg]"); if (!b || b.getAttribute("aria-pressed") === "true") return;
      var to = b.getAttribute("data-lg"), u = new URL(location.href);
      try { if (to === "en") localStorage.setItem(KEY, "en"); else localStorage.removeItem(KEY); u.searchParams.delete("lang"); if (localStorage.getItem(KEY) !== (to === "en" ? "en" : null)) throw 0; } catch (x) { u.searchParams.set("lang", to); }
      d.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      if (u.href === location.href) location.reload(); else location.replace(u.href);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
})();
