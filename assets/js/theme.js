/* HEXORA — site colour modes
   • Runs in <head> before the page is drawn, so a saved mode never flashes the default first.
   • data-theme on <html> picks the colours (assets/css/theme.css); data-tone says light or dark.
   • A palette button in the header opens the list. The choice is kept in this browser (hx_theme). */
(function () {
  "use strict";
  var KEY = "hx_theme", root = document.documentElement;
  var THEMES = [
    { id: "dark",    name: "Dark",    tone: "dark",  note: "Hexora blue, the default", sw: ["#070B17", "#2F6BFF", "#19C8FF"], bar: "#05060C" },
    { id: "light",   name: "White",   tone: "light", note: "Light pages, dark text",   sw: ["#F4F6FB", "#2F5BEA", "#0A1030"], bar: "#F4F6FB" },
    { id: "classic", name: "Classic", tone: "dark",  note: "Navy and gold",            sw: ["#0B1530", "#C8922A", "#F2D28B"], bar: "#0B1530" },
    { id: "red",     name: "Red",     tone: "dark",  note: "Black and crimson",        sw: ["#0F0609", "#E0294F", "#FF8296"], bar: "#0F0609" },
    { id: "ocean",   name: "Ocean",   tone: "dark",  note: "Deep sea and teal",        sw: ["#03141A", "#0F9488", "#43E5D2"], bar: "#03141A" },
    { id: "purple",  name: "Purple",  tone: "dark",  note: "Violet and pink",          sw: ["#0E0718", "#8B2CF0", "#F06BC0"], bar: "#0E0718" }
  ];
  // each mode's colours are in assets/css/themes/<id>.css (made by tools/themes/build.py); Dark needs none
  var VER = "20261203a";
  var me = document.currentScript, base = me && me.src ? me.src.replace(/js\/theme\.js.*$/, "css/themes/") : "assets/css/themes/";
  function sheet(id, done) {
    var old = document.getElementById("hx-theme-css");
    if (id === "dark") { if (old) old.parentNode.removeChild(old); if (done) done(); return; }
    if (old && old.getAttribute("data-mode") === id) { if (done) done(); return; }
    var l = document.createElement("link");
    l.rel = "stylesheet"; l.href = base + id + ".css?v=" + VER;
    l.setAttribute("blocking", "render");   // first load: the page waits for its colours instead of flashing Dark
    l.setAttribute("data-mode", id);
    var swap = function () { if (old && old.parentNode) old.parentNode.removeChild(old); l.id = "hx-theme-css"; if (done) done(); };
    if (done) { l.onload = swap; l.onerror = swap; } else swap();
    document.head.appendChild(l);
  }
  function find(id) { for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i]; return THEMES[0]; }
  function saved() { try { return localStorage.getItem(KEY) || ""; } catch (e) { return ""; } }

  function apply(id) {
    var t = find(id);
    root.setAttribute("data-theme", t.id);
    root.setAttribute("data-tone", t.tone);
    root.style.colorScheme = t.tone;
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute("content", t.bar);
    return t;
  }
  var current = apply(saved());
  sheet(current.id);

  function set(id) {
    var next = find(id);
    // the new colours are loaded first, then the page switches to them in one go
    sheet(next.id, function () {
      root.classList.add("th-switch");   // colours cross-fade once, then transitions go back to normal
      current = apply(next.id);
      clearTimeout(set._t); set._t = setTimeout(function () { root.classList.remove("th-switch"); }, 450);
      paintList();
      try { window.dispatchEvent(new CustomEvent("hx:theme", { detail: current.id })); } catch (e) { /* old browser */ }
    });
    try { if (next.id === "dark") localStorage.removeItem(KEY); else localStorage.setItem(KEY, next.id); } catch (e) { /* private mode: this visit only */ }
  }

  /* ---------- the header button and its list ---------- */
  var btn, pop;
  var ICON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7H16a5 5 0 0 0 5-5C21 6.4 17 3 12 3z"/>' +
    '<circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7" r="1.2"/><circle cx="15.5" cy="7.5" r="1.2"/></svg>';

  function swatch(t) {
    return '<span class="th-sw" aria-hidden="true" style="background:' + t.sw[0] + '"><i style="background:' + t.sw[1] + '"></i><i style="background:' + t.sw[2] + '"></i></span>';
  }
  function paintList() {
    if (!pop) return;
    var items = pop.querySelectorAll("[data-theme-id]");
    for (var i = 0; i < items.length; i++) items[i].setAttribute("aria-checked", items[i].getAttribute("data-theme-id") === current.id ? "true" : "false");
  }
  function openPop() {
    pop.hidden = false; btn.setAttribute("aria-expanded", "true");
    var on = pop.querySelector('[aria-checked="true"]') || pop.querySelector("[data-theme-id]");
    if (on) on.focus({ preventScroll: true });
  }
  function closePop(back) {
    if (!pop || pop.hidden) return;
    pop.hidden = true; btn.setAttribute("aria-expanded", "false");
    if (back) btn.focus({ preventScroll: true });
  }

  function build() {
    var end = document.querySelector(".hx-end");
    if (!end || document.querySelector(".th-btn")) return;
    var wrap = document.createElement("div");
    wrap.className = "th-wrap";
    wrap.innerHTML = '<button type="button" class="th-btn" aria-haspopup="true" aria-expanded="false" aria-label="Site එකේ colour mode එක මාරු කරන්න" title="Colour mode">' + ICON + "</button>" +
      '<div class="th-pop" role="menu" aria-label="Colour mode" hidden><p class="th-title">Colour mode</p>' +
      THEMES.map(function (t) {
        return '<button type="button" role="menuitemradio" class="th-item" data-theme-id="' + t.id + '" aria-checked="false">' + swatch(t) +
          '<span class="th-txt"><b>' + t.name + "</b><small>" + t.note + '</small></span><svg class="th-tick" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg></button>';
      }).join("") + "</div>";
    end.insertBefore(wrap, end.firstChild);
    btn = wrap.querySelector(".th-btn"); pop = wrap.querySelector(".th-pop");
    paintList();

    btn.addEventListener("click", function () { pop.hidden ? openPop() : closePop(true); });
    pop.addEventListener("click", function (e) {
      var it = e.target.closest("[data-theme-id]");
      if (!it) return;
      set(it.getAttribute("data-theme-id"));
      closePop(true);
    });
    pop.addEventListener("keydown", function (e) {
      var items = Array.prototype.slice.call(pop.querySelectorAll("[data-theme-id]")), i = items.indexOf(document.activeElement);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        var n = e.key === "ArrowDown" ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
        items[n].focus();
      } else if (e.key === "Home") { e.preventDefault(); items[0].focus(); }
      else if (e.key === "End") { e.preventDefault(); items[items.length - 1].focus(); }
      else if (e.key === "Tab") closePop(false);
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closePop(true); });
    document.addEventListener("pointerdown", function (e) { if (pop && !pop.hidden && !wrap.contains(e.target)) closePop(false); });
  }

  // another tab changed the mode: follow it
  window.addEventListener("storage", function (e) { if (e.key === KEY) { var id = find(e.newValue || "dark").id; sheet(id, function () { current = apply(id); paintList(); }); } });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
  window.HXTheme = { set: set, list: THEMES, get: function () { return current.id; } };
})();
