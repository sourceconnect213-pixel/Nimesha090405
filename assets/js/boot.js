/* HEXORA — loads the content saved from the admin panel, then the page scripts.
   The admin panel saves prices, contact, services and the notice bar to Firestore
   (site/content). This file puts that copy into window.HEXORA / window.HX_SERVICES
   and then loads the scripts listed in data-load, in order.
   • A copy is kept in this browser. If it is less than 10 minutes old the page starts with it
     right away, and the fresh copy fetched in the background is used from the next page.
   • No Firebase set up, offline or slow (> 1.5 s): the last copy in this browser, or the
     built-in config.js / services.js, is used. The site never waits on Firebase for long. */
(function () {
  "use strict";
  const me = document.currentScript;
  const scripts = ((me && me.getAttribute("data-load")) || "").split(/\s+/).filter(Boolean);
  const base = me && me.src ? me.src.replace(/[^/?#]*([?#].*)?$/, "") : "assets/js/";
  const ver = me && me.src ? (me.src.match(/[?&]v=([\w.-]+)/) || [])[1] : "";   // the page scripts get boot.js's ?v=, so a new release is not served from an old cache
  const F = window.HX_FIREBASE || {};
  const KEY = "hx_content_v1", FRESH = 10 * 60000, WAIT = 1500;
  let started = false;
  const srcOf = src => base + src + (ver && src.indexOf("?") < 0 ? "?v=" + ver : "");
  scripts.forEach(src => { const l = document.createElement("link"); l.rel = "preload"; l.as = "script"; l.href = srcOf(src); document.head.appendChild(l); });   // they download while the saved content is on its way

  function readCache() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function writeCache(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { /* storage blocked */ } }

  // Fields added to the built-in packages / add-ons after the admin saved them (badge, ...) are filled in; a field the admin cleared stays cleared.
  function fillMissing(saved, builtin) {
    if (!saved || !builtin) return;
    Object.keys(builtin).forEach(k => { if (saved[k] && typeof saved[k] === "object") Object.keys(builtin[k]).forEach(f => { if (saved[k][f] === undefined) saved[k][f] = builtin[k][f]; }); });
  }
  // Spelling / wording fixes for texts saved from the admin panel (Pages tab): [text on the page, saved text, fixed text].
  // A fix applies only while the saved text is still exactly the old one, so a later edit in the admin panel always wins.
  const TEXT_FIX = [
    ["Mobile app එකක්, website එකක්, business system එකක් හරි logo එකක් — ඕන දේ තෝරලා price එක දැන්ම බලන්න. Code එකයි files ඔක්කොමයි ඔයාගේ.", "අපි website විතරක් නෙමෙයි business system,Mobile app,logo ඔයාගෙ business එකේ ඔක්කොම අපි කරනව!!                                              Prices බලන්න පල්ලෙහාට යන්න", "අපි website විතරක් නෙමෙයි — business system, mobile app, logo, ඔයාගේ business එකට ඕන ඔක්කොම අපි කරනවා. පහළින් prices බලන්න."],
    ["දවස් 30ක් free fixes", "දවස් 30ක් Free Maintenace", "දවස් 30ක් Free Maintenance"],
    ["මිල කලින්ම", "පැකේජයේ සදහන් මිල පමණයි.", "පැකේජයේ සඳහන් මිල පමණයි."],
    ["ප්‍රශ්න ටිකකට උත්තර දෙන්න. ඔයාගේ project එකට යන මුදල විනාඩි 2කින් බලාගන්න පුළුවන්. Quote එකට කිසිම ගාස්තුවක් නෑ.", "ඔබට අවශ්‍ය ආකාරයට ඔබගේ අදහස අපට දන්වන්න අප එය නිවැරදි ලෙස සුරක්ෂිතව අලංකාරවත් ලෙස සාදා දෙන්නම්..", "ඔබට අවශ්‍ය ආකාරයට ඔබගේ අදහස අපට දන්වන්න. අපි එය නිවැරදිව, ආරක්ෂිතව සහ ලස්සනට හදලා දෙන්නම්."],
    ["ඔයාගෙ පලවෙනි development එක 50% ගෙවලා ටික ටික ගෙවමුද?", "ඔයාගෙ පලවෙනි development එක 70% ගෙවලා ටික ටික ගෙවමුද?", "ඔයාගෙ පළවෙනි development එක 65% ගෙවලා ටික ටික ගෙවමුද?"]
  ];
  function fixTexts(tx) { TEXT_FIX.forEach(f => { if (tx[f[0]] === f[1]) tx[f[0]] = f[2]; }); return tx; }
  // Saved values win; keys that only exist in the built-in files (added later in code) are kept.
  function apply(c) {
    if (!c) return;
    try {
      const conf = c.config ? JSON.parse(c.config) : null, svc = c.services ? JSON.parse(c.services) : null;
      if (conf && typeof conf === "object") {
        const built = window.HEXORA || {};
        // a new approved package list in config.js (packagesVersion) replaces an older copy saved from the admin panel
        if (built.packagesVersion && conf.packagesVersion !== built.packagesVersion) {
          ["packages", "addons", "packagesVersion", "packagesFixedLkr", "packageNote", "packageTerms", "packageFees", "packageFeesWeb", "packageFeesBackend", "packageFeesAI", "packageFeesMaint", "packageTermsMonthly", "packageQuote", "freeSupportMonths", "advancePercent"].forEach(k => { conf[k] = built[k]; });
        }
        // a new phone number in config.js (contactVersion) replaces the older one saved from the admin panel
        if (built.contactVersion && conf.contactVersion !== built.contactVersion) ["whatsapp", "phoneDisplay", "contactVersion"].forEach(k => { conf[k] = built[k]; });
        if (built.emailVersion && conf.emailVersion !== built.emailVersion) ["email", "emailVersion"].forEach(k => { conf[k] = built[k]; });
        // a new advance % in config.js (termsVersion) replaces the older one saved from the admin panel
        if (built.termsVersion && conf.termsVersion !== built.termsVersion) ["advancePercent", "termsVersion"].forEach(k => { conf[k] = built[k]; });
        // new wording for the option lists (labels / notes) in config.js (textVersion): prices saved from the admin panel stay
        if (built.textVersion && conf.textVersion !== built.textVersion) {
          ["types", "sizes", "features", "design", "extras", "creative", "urgency"].forEach(k => {
            const b = built[k], c = conf[k];
            if (b && c) Object.keys(b).forEach(id => { if (c[id]) ["label", "note"].forEach(f => { if (b[id][f] !== undefined) c[id][f] = b[id][f]; }); });
          });
          conf.textVersion = built.textVersion;
        }
        fillMissing(conf.packages, built.packages); fillMissing(conf.addons, built.addons);
        window.HEXORA = Object.assign({}, built, conf);
      }
      // new wording for the work steps and the shared FAQ in services.js (textv) replaces an older saved copy of them
      if (svc && window.HX_SERVICES && window.HX_SERVICES.textv && svc.textv !== window.HX_SERVICES.textv) {
        delete svc.categories; delete svc.commonFaq;
        if (svc.home) { const bh = window.HX_SERVICES.home || {}; svc.home = Object.assign({}, svc.home, { steps: bh.steps, faq: bh.faq }); }   // "අපේ වැඩ" / reviews saved from the admin panel stay
        svc.textv = window.HX_SERVICES.textv;
      }
      if (svc && Array.isArray(svc.list)) {
        // a service whose built-in text is versioned (pkgv, the Mobile Apps page) replaces an older saved copy of itself
        const bl = (window.HX_SERVICES && window.HX_SERVICES.list) || [];
        svc.list = svc.list.map(x => { const b = bl.find(y => y.slug === x.slug); return b && b.pkgv && x.pkgv !== b.pkgv ? b : x; });
        window.HX_SERVICES = Object.assign({}, window.HX_SERVICES, svc);
      }
      const tx = c.texts ? JSON.parse(c.texts) : null;   // text changes from the admin panel's Pages tab (sitetext.js applies them)
      if (tx && typeof tx === "object" && !Array.isArray(tx)) window.HX_TEXTS = fixTexts(tx);
    } catch (e) { /* a broken copy: keep the built-in data */ }
  }
  function start(c) {
    if (started) return;
    started = true;
    apply(c);
    scripts.forEach(src => {
      const s = document.createElement("script");
      s.src = srcOf(src); s.async = false;   // run in the listed order
      document.body.appendChild(s);
    });
  }

  if (!F.projectId || !window.fetch) return start(null);

  const cache = readCache();
  const fresh = cache && Date.now() - cache.at < FRESH;
  if (fresh) start(cache);

  const url = "https://firestore.googleapis.com/v1/projects/" + encodeURIComponent(F.projectId) +
    "/databases/(default)/documents/site/content?mask.fieldPaths=config&mask.fieldPaths=services&mask.fieldPaths=texts" +
    (F.apiKey ? "&key=" + encodeURIComponent(F.apiKey) : "");
  const ctrl = "AbortController" in window ? new AbortController() : null;
  const timer = setTimeout(() => { start(cache); if (ctrl) setTimeout(() => ctrl.abort(), 10000); }, WAIT);

  fetch(url, { cache: "no-store", signal: ctrl ? ctrl.signal : undefined })
    .then(r => (r.ok ? r.json() : r.status === 404 ? null : Promise.reject(r.status)))
    .then(doc => {
      const f = (doc && doc.fields) || {};
      const c = f.config && f.services ? { at: Date.now(), config: f.config.stringValue, services: f.services.stringValue, texts: f.texts ? f.texts.stringValue : "" } : null;
      if (c) writeCache(c);
      else try { localStorage.removeItem(KEY); } catch (e) { /* storage blocked */ }
      clearTimeout(timer);
      start(c);
    })
    .catch(() => { clearTimeout(timer); start(cache); });
})();
