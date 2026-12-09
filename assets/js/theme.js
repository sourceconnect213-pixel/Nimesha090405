/* HEXORA — colour themes. Loaded in <head> of every site page, before the page draws, so a chosen theme never flashes dark first.
   Themes: dark (the site as built, no extra file), light, classic, red, emerald, and auto (light or dark, as the device is set).
   A theme other than dark is the file assets/css/theme-<name>.css (made by tools/themes/build.py).
   The choice is kept in this browser (localStorage "hx_theme"). nav.js draws the switch; it calls hxTheme.set(name). */
(function () {
  "use strict";
  var KEY = "hx_theme", VER = "20261209a";
  var LIST = [
    { id: "auto", label: "Auto", note: "Phone / computer එකේ setting එක අනුව", sw: ["#F1F2F9", "#05060C"] },
    { id: "dark", label: "Dark", note: "Hexora blue", sw: ["#05060C", "#2F6BFF"] },
    { id: "light", label: "Light", note: "සුදු", sw: ["#F6F7FC", "#003FDA"] },
    { id: "classic", label: "Classic", note: "Cream, navy, gold", sw: ["#F7F1E3", "#B8860B"] },
    { id: "red", label: "Red", note: "Hexora red", sw: ["#0B0909", "#E5252A"] },
    { id: "emerald", label: "Emerald", note: "කොළ", sw: ["#060B0A", "#10B981"] }
  ];
  var BAR = { dark: "#05060C", light: "#F1F2F9", classic: "#F5EFE1", red: "#0B0909", emerald: "#060B0A" };
  var root = document.documentElement;
  var me = document.currentScript, base = me && me.src ? me.src.replace(/js\/theme\.js.*$/, "css/") : "assets/css/";
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: light)") : null;   // the device asks for light

  function read() { try { return localStorage.getItem(KEY) || "dark"; } catch (e) { return "dark"; } }
  function write(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* storage blocked: this page only */ } }
  function valid(v) { for (var i = 0; i < LIST.length; i++) if (LIST[i].id === v) return v; return "dark"; }
  // what is shown for a choice ("auto" becomes light or dark)
  function shown(choice) { return choice === "auto" ? (mq && mq.matches ? "light" : "dark") : choice; }
  function href(t) { return base + "theme-" + t + ".css?v=" + VER; }
  function bar(t) { var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute("content", BAR[t] || BAR.dark); }

  var choice = valid(read()), cur = shown(choice);
  root.setAttribute("data-theme", cur);
  // the first draw waits for the theme's file (a stylesheet written by the parser blocks the first paint, like the others)
  if (cur !== "dark") document.write('<link rel="stylesheet" id="hx-theme-css" href="' + href(cur) + '">');
  bar(cur);

  // a change while the page is open: the new file loads first, then the page switches in one step
  function apply(t) {
    var old = document.getElementById("hx-theme-css");
    if (t === "dark") { root.setAttribute("data-theme", "dark"); if (old) old.parentNode.removeChild(old); finish(t); return; }
    var l = document.createElement("link");
    l.rel = "stylesheet"; l.href = href(t);
    l.onload = function () { root.setAttribute("data-theme", t); if (old && old !== l) old.parentNode.removeChild(old); l.id = "hx-theme-css"; finish(t); };
    l.onerror = function () { if (l.parentNode) l.parentNode.removeChild(l); };
    document.head.appendChild(l);
  }
  function finish(t) {
    cur = t; bar(t);
    try { document.dispatchEvent(new CustomEvent("hx:theme", { detail: { theme: t, choice: choice } })); } catch (e) { /* old browser */ }
  }
  function set(c) {
    choice = valid(c); write(choice);
    var t = shown(choice);
    if (t !== cur) apply(t); else finish(t);
  }
  if (mq && mq.addEventListener) mq.addEventListener("change", function () { if (choice === "auto") { var t = shown("auto"); if (t !== cur) apply(t); } });
  // another tab changed it
  window.addEventListener("storage", function (e) { if (e.key === KEY) { choice = valid(e.newValue); var t = shown(choice); if (t !== cur) apply(t); } });

  window.hxTheme = { list: LIST, get: function () { return choice; }, current: function () { return cur; }, set: set };

  /* ---------- the switch: a palette button in the header, and a "Colours" row in the phone menu ---------- */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function opts(cls) {
    return LIST.map(function (o) {
      return '<button type="button" class="' + cls + '" data-th="' + o.id + '" aria-pressed="' + (o.id === choice) + '">' +
        '<i class="hx-th-sw" aria-hidden="true" style="--a:' + o.sw[0] + ";--b:" + o.sw[1] + '"></i><span><b>' + esc(o.label) + "</b><small>" + esc(o.note) + "</small></span></button>";
    }).join("");
  }
  function paint() {
    var b = document.querySelectorAll("[data-th]");
    for (var i = 0; i < b.length; i++) b[i].setAttribute("aria-pressed", String(b[i].getAttribute("data-th") === choice));
  }
  function draw() {
    var end = document.querySelector(".hx-end");
    if (end && !document.querySelector(".hx-theme")) {
      var box = document.createElement("div");
      box.className = "hx-theme";
      box.innerHTML = '<button type="button" class="hx-th-btn" aria-haspopup="true" aria-expanded="false" aria-controls="hx-th-menu" aria-label="Site එකේ colours මාරු කරන්න" title="Colours">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.7-.9 1.4-1.8-.3-.9.2-1.9 1.2-1.9H17a4 4 0 0 0 4-4c0-5.2-4-10.3-9-10.3z"/><circle cx="7.5" cy="11" r="1.3"/><circle cx="10" cy="7" r="1.3"/><circle cx="14.5" cy="7" r="1.3"/><circle cx="17.2" cy="10.6" r="1.3"/></svg></button>' +
        '<div class="hx-th-menu" id="hx-th-menu" role="group" aria-label="Site එකේ colours" hidden><p class="hx-th-h">Colours</p>' + opts("hx-th-opt") + "</div>";
      var before = end.querySelector(".hx-cart") || end.firstChild;
      end.insertBefore(box, before);
      var btn = box.querySelector(".hx-th-btn"), menu = box.querySelector(".hx-th-menu");
      var show = function (on) {
        menu.hidden = !on; btn.setAttribute("aria-expanded", String(on));
        if (on) { var f = menu.querySelector('[aria-pressed="true"]') || menu.querySelector("[data-th]"); if (f) f.focus({ preventScroll: true }); }
      };
      btn.addEventListener("click", function () { show(menu.hidden); });
      document.addEventListener("click", function (e) { if (!menu.hidden && !box.contains(e.target)) show(false); });
      box.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && !menu.hidden) { e.stopPropagation(); show(false); btn.focus(); return; }
        if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !menu.hidden) {
          var all = Array.prototype.slice.call(menu.querySelectorAll("[data-th]")), i = all.indexOf(document.activeElement);
          e.preventDefault(); all[(i + (e.key === "ArrowDown" ? 1 : all.length - 1)) % all.length].focus();
        }
      });
    }
    var card = document.querySelector("#hx-sheet .hx-sheet-card");
    if (card && !card.querySelector(".hx-th-row")) {
      var row = document.createElement("div");
      row.className = "hx-th-row"; row.setAttribute("role", "group"); row.setAttribute("aria-label", "Site එකේ colours");
      row.innerHTML = '<p class="hx-th-h">Colours</p><div class="hx-th-chips">' + opts("hx-th-chip") + "</div>";
      var quick = card.querySelector(".hx-sheet-quick");
      card.insertBefore(row, quick || null);
    }
    document.addEventListener("click", function (e) {
      var o = e.target.closest && e.target.closest("[data-th]");
      if (!o) return;
      set(o.getAttribute("data-th")); paint();
      var menu = o.closest(".hx-th-menu");   // the header menu closes after a pick; the phone menu's row stays (its sheet has its own close)
      if (menu) { menu.hidden = true; var bt = document.querySelector(".hx-th-btn"); if (bt) { bt.setAttribute("aria-expanded", "false"); bt.focus({ preventScroll: true }); } }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", draw); else draw();
})();
