/* HEXORA — voice answers: a "අහන්න" button under every FAQ answer that has a recorded Sinhala answer.
   The recordings are assets/voice/faq/<key>.mp3, where <key> is a hash of the answer's text: when an answer is
   edited in the admin panel its text no longer matches, so its button simply does not appear (never an old answer). */
(function () {
  "use strict";
  const KEYS = new Set("1569f9e2 15d2cf0c 1af093a0 21799f7b 2258cb80 2634f08d 2825b098 29e5bfee 2aaf4f6d 2cbc10ab 2d09bb53 3003e452 337c33a8 3408de19 39d200 3b21edf9 40c268ff 43212fc7 51ed4d2e 670f71dd 67401d40 73ffea8e 752259eb 78206a45 8657efbc 86e1effd 887d5fb3 8c92bce4 90be3978 939c66af 96d0aac1 5d09cfb9 9c559284 ac34bc28 b0bd4c1 b2241222 b2794a41 b29e7a91 b384c3a6 c358e5d5 215b89a7 c3ffb2bc c4e9171 ccf1fc2c cfc41778 d092e818 d95f70be e0085a4d e1c107f4 e3afda04 ef6cea47 f2925898 f2996741 fad632f7".split(" "));
  const fnv = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16); };
  const SPEAK = '<svg class="fv-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>' +
    '<svg class="fv-stop" viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="5.5" width="4" height="13" rx="1"/><rect x="13.5" y="5.5" width="4" height="13" rx="1"/></svg>';
  let audio = null, cur = null;

  function label(b, t) { b.querySelector(".fv-t").textContent = t; }
  function stop() {
    if (audio) audio.pause();
    if (cur) { cur.classList.remove("on", "wait"); cur.setAttribute("aria-pressed", "false"); cur.style.setProperty("--p", "0"); label(cur, "අහන්න"); }
    cur = null;
  }
  function play(b) {
    if (cur === b) return stop();
    stop();
    if (!audio) {
      audio = new Audio(); audio.preload = "none";
      audio.addEventListener("timeupdate", () => { if (cur && audio.duration) cur.style.setProperty("--p", String(audio.currentTime / audio.duration)); });
      audio.addEventListener("playing", () => { if (cur) cur.classList.remove("wait"); });
      audio.addEventListener("ended", stop);
      audio.addEventListener("error", () => { if (cur) { const b2 = cur; stop(); label(b2, "දැන් play වෙන්නේ නෑ"); } });
    }
    cur = b; b.classList.add("on", "wait"); b.setAttribute("aria-pressed", "true"); label(b, "නවත්තන්න");
    audio.src = "assets/voice/faq/" + b.dataset.voice + ".mp3";
    const p = audio.play(); if (p && p.catch) p.catch(() => { if (cur === b) stop(); });
  }
  function add() {
    document.querySelectorAll("#home-faq details, #svc-faq details").forEach(d => {
      const ans = d.querySelector(".ans"); if (!ans || ans.querySelector(".fv")) return;
      const key = fnv(ans.textContent.replace(/\s+/g, " ").trim()); if (!KEYS.has(key)) return;
      const b = document.createElement("button");
      b.type = "button"; b.className = "fv"; b.dataset.voice = key; b.setAttribute("aria-pressed", "false"); b.title = "උත්තරය හඬින් අහන්න";
      b.innerHTML = SPEAK + '<span class="fv-t">අහන්න</span><span class="fv-bar" aria-hidden="true"><i></i></span>';
      b.addEventListener("click", () => play(b));
      (ans.firstElementChild || ans).appendChild(b);
      d.addEventListener("toggle", () => { if (!d.open && cur && d.contains(cur)) stop(); });
    });
  }
  add();
  // the FAQ is drawn again when today's prices arrive or the admin's texts are applied: add the buttons again
  let t = 0;
  new MutationObserver(() => { clearTimeout(t); t = setTimeout(add, 120); }).observe(document.body, { childList: true, subtree: true });
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
})();
