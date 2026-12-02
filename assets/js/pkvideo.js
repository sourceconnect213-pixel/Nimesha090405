/* HEXORA — the package video player. Every package card that has a video gets a "Video එකෙන් බලන්න" row
   (packages.js draws it); this file opens it: the video next to that package's price and buttons, with the
   other videos of the same row to step through (← →, swipe, the list), a transcript, and a link to share.
   Loaded the first time someone taps a video (packages.js), so pages that never play one never download it.
   HXPkgVideo.open(keys, index, { auto }) — keys: package keys in the order shown on the page. */
(function (root) {
  "use strict";
  const doc = document, K = root.HXPkg;
  if (!K || !K.video) return;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const reduce = root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DIR = "assets/video/pk/";
  const sec = s => { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  const svg = d => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + "</svg>";
  const I = {
    play: svg('<path d="M8 5.5v13l11-6.5z"/>'), pause: svg('<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/>'),
    on: svg('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
    off: svg('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>'),
    x: svg('<path d="M6 6l12 12M18 6L6 18"/>'), prev: svg('<path d="M15 6l-6 6 6 6"/>'), next: svg('<path d="M9 6l6 6-6 6"/>'),
    again: svg('<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v4.5h4.5"/>'),
    share: svg('<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 13v6h14v-6"/>'),
    wa: svg('<path d="M12 3.5a8.5 8.5 0 0 0-7.3 12.8L3.5 20.5l4.3-1.1A8.5 8.5 0 1 0 12 3.5z"/><path d="M9 8.6c.2-.4.5-.4.8-.4h.5c.2 0 .4.1.5.4l.6 1.5c.1.2 0 .5-.1.6l-.5.6c-.1.1-.1.3 0 .5.6 1 1.4 1.8 2.4 2.3.2.1.4.1.5 0l.6-.6c.2-.2.4-.2.6-.1l1.5.7c.2.1.4.3.3.5 0 .6-.3 1.2-.9 1.5-.7.4-1.7.4-3.3-.4a9 9 0 0 1-3.6-3.6c-.7-1.5-.6-2.6-.2-3.3z"/>')
  };

  /* ---------- the dialog (built once) ---------- */
  let el, $v, keys = [], idx = 0, lastFocus = null, lines = null, linesP = null, scrubbing = false, unlock = null, hideT = 0;
  function build() {
    el = doc.createElement("div");
    el.className = "pkv"; el.hidden = true;
    el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "pkv-name");
    el.innerHTML =
      '<div class="pkv-scrim" data-act="close"></div>' +
      '<div class="pkv-box">' +
        '<div class="pkv-stage">' +
          '<video class="pkv-video" playsinline preload="none" disablepictureinpicture controlslist="nodownload noplaybackrate"></video>' +
          '<button type="button" class="pkv-tap" data-act="toggle" aria-label="Play / pause"></button>' +
          '<span class="pkv-flash" aria-hidden="true"></span>' +
          '<span class="pkv-spin" aria-hidden="true"></span>' +
          '<div class="pkv-bot">' +
            '<button type="button" class="pkv-ic pkv-pp" data-act="toggle"></button>' +
            '<div class="pkv-bar" role="slider" tabindex="0" aria-label="Video එකේ කොහෙද ඉන්නේ" aria-valuemin="0" aria-valuemax="0" aria-valuenow="0"><span class="pkv-buf"></span><span class="pkv-fill"></span><span class="pkv-knob"></span></div>' +
            '<span class="pkv-time">0:00</span>' +
            '<button type="button" class="pkv-ic" data-act="mute"></button>' +
            '<button type="button" class="pkv-ic pkv-x-m" data-act="close" aria-label="වහන්න">' + I.x + "</button>" +
          "</div>" +
          '<div class="pkv-end" hidden></div>' +
          '<button type="button" class="pkv-sound" data-act="unmute" hidden>' + I.on + "<span>Sound එක on කරන්න</span></button>" +
        "</div>" +
        '<aside class="pkv-info">' +
          '<div class="pkv-head"><p class="pkv-cat"></p>' +
            '<div class="pkv-nav"><button type="button" class="pkv-ic" data-act="prev" aria-label="කලින් package එකේ video එක">' + I.prev + "</button>" +
            '<span class="pkv-count" aria-live="polite"></span>' +
            '<button type="button" class="pkv-ic" data-act="next" aria-label="ඊළඟ package එකේ video එක">' + I.next + "</button></div></div>" +
          '<h2 class="pkv-name" id="pkv-name"></h2>' +
          '<div class="pkv-price"></div>' +
          '<ul class="pkv-inc"></ul>' +
          '<div class="pkv-cta"><a class="btn btn-primary pkv-go" href="#"></a><a class="btn btn-wa pkv-wa" href="#" target="_blank" rel="noopener">' + I.wa + "<span>WhatsApp</span></a></div>" +
          '<div class="pkv-more">' +
            '<details class="pkv-tr"><summary>Video එකේ කියන දේ</summary><ol></ol></details>' +
            '<button type="button" class="pkv-share" data-act="share">' + I.share + '<span>Link එක share කරන්න</span></button>' +
          "</div>" +
          '<div class="pkv-list-wrap"><p class="pkv-list-h">මේ කොටසේ videos</p><div class="pkv-list"></div></div>' +
        "</aside>" +
        '<button type="button" class="pkv-x" data-act="close" aria-label="වහන්න">' + I.x + "</button>" +
      "</div>";
    doc.body.appendChild(el);
    $v = el.querySelector(".pkv-video");
    el.addEventListener("click", onClick);
    doc.addEventListener("keydown", e => { if (open_()) onKey(e); });
    wireBar(); wireSwipe(); wireVideo();
    doc.addEventListener("visibilitychange", () => { if (doc.hidden && open_()) $v.pause(); });
  }
  const $ = s => el.querySelector(s);
  const open_ = () => el && !el.hidden;

  /* ---------- one package into the dialog ---------- */
  function load(i) {
    idx = (i + keys.length) % keys.length;
    const k = keys[idx], d = K.info(k), v = K.video.get(k);
    if (!d || !v) return;
    el.dataset.key = k;
    $(".pkv-cat").textContent = d.catT;
    $(".pkv-name").textContent = d.label;
    $(".pkv-price").innerHTML = (d.from ? "<small>From</small>" : "") + "<b>" + esc(d.price) + "</b>" + (d.per ? "<span>" + esc(d.per) + "</span>" : "") + (d.time ? '<em>' + esc(d.time) + "</em>" : "");
    $(".pkv-inc").innerHTML = d.includes.map(x => "<li>" + esc(x) + "</li>").join("");
    const go = $(".pkv-go"); go.href = d.href; go.textContent = d.cta;
    $(".pkv-wa").href = root.hxWhatsAppLink ? root.hxWhatsAppLink("Hi Hexora, " + d.label + " ගැන තව විස්තර දැනගන්න ඕන.") : "https://wa.me/" + ((root.HEXORA || {}).whatsapp || "94706305377");
    $(".pkv-count").textContent = keys.length > 1 ? (idx + 1) + " / " + keys.length : "";
    el.classList.toggle("solo", keys.length < 2);
    // transcript
    const ol = $(".pkv-tr ol");
    ol.innerHTML = "";
    getLines().then(L => { if (el.dataset.key === k && L && L[k]) ol.innerHTML = L[k].map(t => "<li>" + esc(t) + "</li>").join(""); });
    $(".pkv-tr").hidden = false;
    // the list of the row's videos (redrawn: if a list item had the focus, the new current one takes it)
    const hadFocus = el.contains(doc.activeElement) && !!doc.activeElement.closest(".pkv-list");
    $(".pkv-list").innerHTML = keys.map((x, j) => {
      const dx = K.info(x);
      return '<button type="button" class="pkv-it" data-i="' + j + '"' + (j === idx ? ' aria-current="true"' : "") + '><img src="' + DIR + esc(x) + '.webp" alt="" loading="lazy" decoding="async" width="36" height="64"><span><b>' + esc(dx ? dx.label : x) + "</b><small>" + esc(dx ? (dx.from ? "From " : "") + dx.price + (dx.per || "") : "") + "</small></span></button>";
    }).join("");
    const cur = $(".pkv-list [aria-current]");
    if (cur) { cur.scrollIntoView({ block: "nearest", inline: "nearest" }); if (hadFocus) cur.focus({ preventScroll: true }); }
    // the video
    $(".pkv-end").hidden = true;
    el.classList.remove("ended", "paused");
    el.classList.add("loading");
    $v.poster = DIR + k + ".webp";
    $v.src = DIR + k + ".mp4";
    $v.setAttribute("aria-label", d.label + " video එක");
    paintTime();
    play();
    // the next one's picture, so stepping on feels instant
    if (keys.length > 1) { const n = new Image(); n.src = DIR + keys[(idx + 1) % keys.length] + ".webp"; }
  }
  // with sound after a tap; if the browser refuses (a shared link opened it), play muted and offer the sound
  function play() {
    const p = $v.play();
    if (p && p.catch) p.catch(() => { $v.muted = true; $v.play().catch(() => el.classList.add("paused")); paintMute(); });
    paintMute();
  }
  function paintMute() {
    const b = $('[data-act="mute"]');
    b.innerHTML = $v.muted ? I.off : I.on;
    b.setAttribute("aria-label", $v.muted ? "Sound on කරන්න" : "Sound off කරන්න");
    $(".pkv-sound").hidden = !$v.muted;
  }
  function paintPP() {
    const pp = $(".pkv-pp"), paused = $v.paused;
    pp.innerHTML = paused ? I.play : I.pause;
    pp.setAttribute("aria-label", paused ? "Play" : "Pause");
    el.classList.toggle("paused", paused && !el.classList.contains("ended"));
  }
  function paintTime() {
    const d = $v.duration || (K.video.get(el.dataset.key) || [0])[0] || 0, t = $v.currentTime || 0, k = d ? Math.min(1, t / d) : 0;
    $(".pkv-fill").style.transform = "scaleX(" + k + ")";
    $(".pkv-knob").style.left = (k * 100) + "%";
    $(".pkv-time").textContent = sec(t) + " / " + sec(d);
    const bar = $(".pkv-bar");
    bar.setAttribute("aria-valuemax", String(Math.round(d))); bar.setAttribute("aria-valuenow", String(Math.round(t)));
    bar.setAttribute("aria-valuetext", sec(t) + " / " + sec(d));
    try { if ($v.buffered.length && d) $(".pkv-buf").style.transform = "scaleX(" + Math.min(1, $v.buffered.end($v.buffered.length - 1) / d) + ")"; } catch (e) { /* not yet */ }
  }
  function flash(kind) {
    if (reduce) return;
    const f = $(".pkv-flash");
    f.innerHTML = I[kind]; f.classList.remove("go"); void f.offsetWidth; f.classList.add("go");
  }
  function ended() {
    el.classList.add("ended");
    const d = K.info(el.dataset.key), nk = keys.length > 1 ? keys[(idx + 1) % keys.length] : null, nd = nk && K.info(nk);
    const end = $(".pkv-end");
    end.innerHTML = '<p class="pkv-end-t">' + esc(d.label) + "</p>" +
      '<a class="btn btn-primary" href="' + esc(d.href) + '">' + esc(d.cta) + "</a>" +
      '<div class="pkv-end-row"><button type="button" class="btn" data-act="again">' + I.again + "<span>නැවත බලන්න</span></button>" +
      (nd ? '<button type="button" class="btn" data-act="next">' + "<span>ඊළඟ: " + esc(nd.label) + "</span>" + I.next + "</button>" : "") + "</div>";
    end.hidden = false;
    paintPP();
  }

  /* ---------- open / close ---------- */
  function open(list, i, opts) {
    if (!el) build();
    keys = list.filter(k => K.video.get(k) && K.info(k));
    if (!keys.length) return;
    clearTimeout(hideT);
    const already = open_() && el.classList.contains("on");
    if (!already) lastFocus = doc.activeElement;
    // only one thing talks at a time: the FAQ voices and any other player stop
    doc.querySelectorAll("audio, video").forEach(m => { if (m !== $v && !m.paused) m.pause(); });
    el.hidden = false;
    if (!unlock) lock();
    void el.offsetWidth; el.classList.add("on");
    $v.muted = !!(opts && opts.auto);
    load(Math.max(0, keys.indexOf(list[i])));
    setTimeout(() => { const x = root.innerWidth > 760 ? $(".pkv-x") : $(".pkv-x-m"); if (x) x.focus({ preventScroll: true }); }, 30);
  }
  function close() {
    if (!open_()) return;
    $v.pause(); $v.removeAttribute("src"); $v.load();   // stop the download too
    el.classList.remove("on");
    const done = () => { el.hidden = true; };
    clearTimeout(hideT);
    if (reduce) done(); else hideT = setTimeout(done, 220);
    if (unlock) { unlock(); unlock = null; }
    if (/^#play-/.test(location.hash)) { try { history.replaceState(null, "", location.pathname + location.search + "#pkg-" + el.dataset.key); } catch (e) { /* file:// */ } }
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function lock() {
    const h = doc.documentElement, b = doc.body, y = root.scrollY, w = root.innerWidth - h.clientWidth;
    const prev = [h.style.overflow, b.style.paddingRight];
    h.style.overflow = "hidden"; if (w > 0) b.style.paddingRight = w + "px";
    unlock = () => { h.style.overflow = prev[0]; b.style.paddingRight = prev[1]; if (Math.abs(root.scrollY - y) > 2) root.scrollTo(0, y); };
  }

  /* ---------- input ---------- */
  function toggle() {
    if (el.classList.contains("ended")) { again(); return; }
    if ($v.paused) { $v.play().catch(() => {}); flash("play"); } else { $v.pause(); flash("pause"); }
  }
  function again() { $(".pkv-end").hidden = true; el.classList.remove("ended"); $v.currentTime = 0; $v.play().catch(() => {}); }
  function step(n) { if (keys.length > 1) load(idx + n, false); }
  async function share() {
    const k = el.dataset.key, d = K.info(k);
    const url = location.origin + location.pathname.replace(/[^/]*$/, "") + "packages.html#play-" + k;
    const b = $(".pkv-share span");
    try {
      if (navigator.share && root.matchMedia("(pointer: coarse)").matches) { await navigator.share({ title: d.label + " · Hexora", url: url }); return; }
      await navigator.clipboard.writeText(url);
      b.textContent = "Link එක copy වුණා ✓";
    } catch (e) { b.textContent = url; }
    setTimeout(() => { b.textContent = "Link එක share කරන්න"; }, 2600);
  }
  function onClick(e) {
    const it = e.target.closest(".pkv-it");
    if (it) { load(Number(it.dataset.i), false); return; }
    const a = e.target.closest("[data-act]"); if (!a) return;
    const act = a.dataset.act;
    if (act === "close") close();
    else if (act === "toggle") toggle();
    else if (act === "mute" || act === "unmute") { $v.muted = !$v.muted; if (!$v.muted && $v.paused && !el.classList.contains("ended")) $v.play().catch(() => {}); paintMute(); }
    else if (act === "prev") step(-1);
    else if (act === "next") step(1);
    else if (act === "again") again();
    else if (act === "retry") { $(".pkv-end").hidden = true; el.classList.add("loading"); $v.load(); play(); }
    else if (act === "share") share();
  }
  function onKey(e) {
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    if (e.key === "Tab") {   // keep the focus inside the dialog
      const f = Array.from(el.querySelectorAll("a[href], button:not([disabled]), [tabindex='0'], summary")).filter(x => x.offsetParent !== null || x === doc.activeElement);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (!el.contains(doc.activeElement)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      else if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
      return;
    }
    const t = e.target, typing = /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
    if (typing) return;
    if (t.classList && t.classList.contains("pkv-bar") && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      e.preventDefault(); $v.currentTime = Math.max(0, Math.min($v.duration || 0, $v.currentTime + (e.key === "ArrowRight" ? 5 : -5))); paintTime(); return;
    }
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    else if ((e.key === " " || e.key === "k") && !(t.tagName === "BUTTON" || t.tagName === "A" || t.tagName === "SUMMARY")) { e.preventDefault(); toggle(); }
    else if (e.key === "m") { $v.muted = !$v.muted; paintMute(); }
  }
  function wireBar() {
    const bar = $(".pkv-bar");
    const seek = e => { const r = bar.getBoundingClientRect(), k = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); if ($v.duration) { $v.currentTime = k * $v.duration; paintTime(); } };
    bar.addEventListener("pointerdown", e => { scrubbing = true; bar.setPointerCapture(e.pointerId); el.classList.add("scrub"); seek(e); });
    bar.addEventListener("pointermove", e => { if (scrubbing) seek(e); });
    const up = () => { scrubbing = false; el.classList.remove("scrub"); };
    bar.addEventListener("pointerup", up); bar.addEventListener("pointercancel", up);
  }
  // phones: swipe sideways on the video for the next / last package (a tap still plays and pauses)
  function wireSwipe() {
    const st = $(".pkv-stage"); let x0 = 0, y0 = 0, t0 = 0, on = false;
    st.addEventListener("touchstart", e => { if (e.target.closest(".pkv-bot, .pkv-top, .pkv-end")) return; const p = e.touches[0]; x0 = p.clientX; y0 = p.clientY; t0 = Date.now(); on = true; }, { passive: true });
    st.addEventListener("touchend", e => {
      if (!on) return; on = false;
      const p = e.changedTouches[0], dx = p.clientX - x0, dy = p.clientY - y0;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4 && Date.now() - t0 < 700 && keys.length > 1) { e.preventDefault(); step(dx < 0 ? 1 : -1); }
      else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.6 && Date.now() - t0 < 700) { e.preventDefault(); close(); }   // pull down to close
    });
  }
  function wireVideo() {
    ["play", "pause"].forEach(ev => $v.addEventListener(ev, paintPP));
    $v.addEventListener("timeupdate", () => { if (!scrubbing) paintTime(); });
    $v.addEventListener("progress", paintTime);
    $v.addEventListener("loadedmetadata", paintTime);
    $v.addEventListener("waiting", () => el.classList.add("loading"));
    ["playing", "canplay", "error"].forEach(ev => $v.addEventListener(ev, () => el.classList.remove("loading")));
    // a video that does not load (no signal): say so, with a retry
    $v.addEventListener("error", () => {
      if (!$v.getAttribute("src")) return;   // closing removes the source on purpose
      const end = $(".pkv-end");
      end.innerHTML = '<p class="pkv-end-t">Video එක load වුණේ නෑ</p><p class="pkv-end-s">Internet එක check කරලා නැවත try කරන්න.</p>' +
        '<button type="button" class="btn btn-primary" data-act="retry">' + I.again + "<span>නැවත try කරන්න</span></button>";
      end.hidden = false;
    });
    $v.addEventListener("ended", ended);
    $v.addEventListener("volumechange", paintMute);
  }
  function getLines() {
    if (lines) return Promise.resolve(lines);
    if (!linesP) linesP = fetch(DIR + "lines.json?v=" + K.video.ver).then(r => r.ok ? r.json() : null).then(j => (lines = j)).catch(() => null);
    return linesP;
  }

  root.HXPkgVideo = { open: open, close: close };
})(window);
