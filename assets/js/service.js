/* HEXORA — service pages: service.html?s=<slug>  (no slug = all services)
   Text comes from services.js, prices from config.js. This file runs before
   main.js, so main.js still adds the reveal animations, live LKR prices and
   contact links to everything rendered here. */
(function () {
  "use strict";
  const C = window.HEXORA, P = window.HXPrice, S = window.HX_SERVICES;
  const root = document.getElementById("svc-root");
  if (!root || !C || !P || !S) return;
  const $ = (s, r = document) => r.querySelector(s);
  const SITE = "https://hexoraworks.com";
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const lkrText = usd => P.formatLKR(P.smartRound(usd * C.fallbackRate, C));
  const money = usd => '<span data-price-usd="' + usd + '">' + lkrText(usd) + "</span>";
  // icons are small SVG shapes typed in the admin panel: only plain shapes with plain attributes are drawn (no scripts, handlers or links)
  const SHAPES = /^(?:\s*<(?:path|circle|rect|line|polyline|polygon|ellipse)(?:\s+(?!on|href|xlink)[a-z-]+="[^"<>]*")*\s*\/?>)*\s*$/i;
  const icon = inner => '<svg viewBox="0 0 24 24" aria-hidden="true">' + (SHAPES.test(inner || "") ? inner : "") + "</svg>";
  const arrow = '<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const bySlug = slug => S.list.find(x => x.slug === slug);
  const inCat = cat => S.list.filter(x => x.cat === cat);
  const link = s => "service.html?s=" + encodeURIComponent(s.slug);

  /* ---------- prices from config.js ---------- */
  const POOLS = { type: "types", creative: "creative", feature: "features", extra: "extras", maint: "sizes", design: "design", package: "packages" };
  function refOf(ref) {
    for (const kind in POOLS) {
      if (!ref[kind]) continue;
      const item = (C[POOLS[kind]] || {})[ref[kind]];
      return item ? { kind: kind, key: ref[kind], item: item } : null;
    }
    return null;
  }
  function usdOf(ref) {
    const r = refOf(ref);
    if (!r) return null;
    if (r.kind === "package") return P.packageUSD(C, r.item.lkr, C.fallbackRate);
    return r.kind === "maint" ? r.item.maintenanceUsd : r.item.usd;
  }
  const weeksText = w => { const lo = Math.max(1, Math.round(w)); return "සති " + lo + " – " + Math.max(lo + 1, Math.round(w * 1.3)); };
  const daysText = d => { const lo = Math.max(1, Math.round(d)); return "දවස් " + lo + " – " + Math.max(lo + 1, Math.ceil(d * 1.3)); };

  /* {support} {advance} {urgent} {feature:ai} {creative:photo} ... */
  function fill(text) {
    return esc(text).replace(/\{(\w+)(?::(\w+))?\}/g, (all, kind, key) => {
      if (!key) {
        if (kind === "support") { const m = C.freeSupportMonths || 1; return m + (m === 1 ? " month" : " months"); }
        if (kind === "advance") return (C.advancePercent || 50) + "%";
        if (kind === "urgent") return ((C.urgency.fast && C.urgency.fast.percent) || 25) + "%";
        return all;
      }
      const usd = usdOf({ [kind]: key });
      return usd == null ? all : money(usd);
    });
  }

  // the Mobile Apps page shows the app packages (set "packages" in the admin panel; old saved data without it: slug mobile-apps)
  const showPk = s => !!C.packages && (s.packages === true || (s.packages === undefined && s.slug === "mobile-apps"));
  const pkCat = s => s.pkgCat || "app";   // which package list a service page shows
  // a service that shows packages does not also show the old generic project-type prices of that kind
  const pricesOf = s => (s.prices || []).filter(r => !(showPk(s) && ((r.type && C.types[r.type] && (pkCat(s) === "web" ? C.types[r.type].kind === "web" : C.types[r.type].kind !== "web")) || ((pkCat(s) === "backend" || pkCat(s) === "ai") && r.feature) || (pkCat(s) === "maint" && (r.maint || r.extra)))));
  function ctaHref(s) {
    if (showPk(s)) return "start-project.html?track=" + ({ web: "web", backend: "backend", ai: "ai", maint: "maint" }[pkCat(s)] || "pkg");
    for (const ref of s.prices || []) {
      const r = refOf(ref);
      if (r && r.kind === "type" && C.types[r.key].kind === "web") return "start-project.html?track=web";
    }
    for (const ref of s.prices || []) {
      const r = refOf(ref);
      if (r && r.kind === "type") return "start-project.html?type=" + r.key;
      if (r && r.kind === "creative") return "start-project.html?track=creative&item=" + r.key;
    }
    return s.cat === "creative" ? "start-project.html?track=creative" : "start-project.html";
  }

  function priceCard(ref, i) {
    const r = refOf(ref);
    if (!r) return "";
    const it = r.item, hot = !!ref.featured;
    const amt = usd => '<div class="price-amt' + (hot ? " grad-text" : "") + '" data-price-usd="' + usd + '">' + lkrText(usd) + "</div>";
    let title = it.label, from = "පටන් ගන්නේ", price, sub, points = [], href = "start-project.html";
    if (r.kind === "type") {
      price = amt(it.usd); sub = "";
      points = [it.note, weeksText(it.weeks) + " විතර (small)", it.includesAdmin ? "Admin panel include" : ""];
      href = "start-project.html?type=" + r.key;
    } else if (r.kind === "creative") {
      price = amt(it.usd); sub = it.unit ? it.unit + " එකක්" : "";
      points = [it.note, daysText(it.days) + " විතර"];
      href = "start-project.html?track=creative&item=" + r.key;
    } else if (r.kind === "package") {
      const pu = P.packageUSD(C, it.lkr, C.fallbackRate);
      from = it.from ? "පටන් ගන්නේ · quote එකට" : "Package · නියමිත මිල";
      // a package price is written as it is in LKR (no data-price-usd, so main.js never rescales it)
      price = C.packagesFixedLkr
        ? '<div class="price-amt' + (hot ? " grad-text" : "") + '">' + (it.from ? '<small class="price-pre">From</small> ' : "") + P.formatLKR(P.packageLKR(C, it.lkr, C.fallbackRate)) + (it.from ? "+" : "") + "</div>"
        : amt(pu);
      sub = it.time || "";
      points = [it.platform, it.screens].filter(Boolean).concat(it.includes || []); href = "start-project.html?package=" + r.key;
    } else if (r.kind === "feature") {
      from = "Add-on feature"; price = amt(it.usd); sub = "";
      points = ["App / website / system එකකට එකතු කරන්න", "කාලයට සති " + it.weeks + "ක් එකතු වෙනවා"];
    } else if (r.kind === "extra") {
      from = "Launch extra"; price = amt(it.usd); sub = "";
      points = [it.note];
    } else if (r.kind === "maint") {
      title = "Maintenance · " + it.label; from = "මාසයට";
      price = amt(it.maintenanceUsd); sub = "මාසයට";
      points = [it.note, "Updates, bug fixes, server checks"];
    } else if (r.kind === "design") {
      from = "Design";
      if (it.percent) {
        price = '<div class="price-amt' + (hot ? " grad-text" : "") + '">+' + it.percent + "%</div>";
        sub = "Project price එකට" + (it.usd ? " + " + money(it.usd) : "");
      } else if (it.usd) { price = amt(it.usd); sub = ""; }
      else { price = '<div class="price-amt">Free</div>'; sub = "Design charge එකක් නෑ"; }
      points = [it.note];
    }
    return '<article class="price-card spot rv' + (hot ? " featured" : "") + '" style="--rd:' + (i % 4) + '">' +
      "<h3>" + esc(title) + '</h3><span class="price-from">' + esc(from) + "</span>" +
      "<div>" + price + (sub ? '<div class="price-usd">' + sub + "</div>" : "") + "</div>" +
      "<ul>" + points.filter(Boolean).map(p => "<li>" + esc(p) + "</li>").join("") + "</ul>" +
      ((r.kind === "creative" || r.kind === "package") && window.HXPkg && window.HXPkg.vidRow ? window.HXPkg.vidRow(r.key) : "") +   // its video, when it has one
      '<a class="btn' + (hot ? " btn-primary" : "") + '" href="' + esc(href) + '">Estimate ගන්න</a></article>';
  }

  /* ---------- the picture next to the service name ---------- */
  function stageHtml(s) {
    let from = "";
    if (showPk(s)) { const v = Object.values(P.packagesOf(C, pkCat(s), s.pkgKeys)).map(p => P.packageLKR(C, p.lkr, C.fallbackRate)); if (v.length) from = P.formatLKR(Math.min.apply(null, v)) + (pkCat(s) === "maint" ? " / මාසයට" : ""); }
    // the service's own picture: the one set in the admin panel, else the picture made for this service (assets/img/services)
    const own = window.HXMedia && window.HXMedia.ok(s.image), def = !own && !s.video && window.HXShop && window.HXShop.img ? window.HXShop.img(s.slug) : "";
    if (own || def) {
      return '<div class="an an-img" data-media-box><img data-media="' + esc(own ? s.image : def) + '" alt="' + (own ? esc(s.name) : "") + '" width="1200" height="900" decoding="async" fetchpriority="high">' +
        '<div class="an-cap"><span class="an-cap-ic">' + icon(s.icon) + "</span><span><b>" + esc(s.name) + "</b>" +
        (from ? "<small>පටන් ගන්නේ " + from + "</small>" : "<small>" + esc(((S.categories[s.cat] || {}).label) || "") + "</small>") + "</span></div></div>";
    }
    if (s.video) {
      return '<div class="an an-video"><video autoplay muted loop playsinline preload="metadata" aria-label="' + esc(s.name) + ' example">' +
        '<source src="' + esc(s.video) + '" type="video/mp4"></video></div>';
    }
    // no picture: a plain spec sheet of the service (what is included, the starting price) — the real offer, not a decoration
    return '<div class="an an-spec" aria-hidden="true"><div class="sp-head"><span class="sp-ic">' + icon(s.icon) + "</span><div><b>" + esc(s.name) + "</b><small>" + esc(((S.categories[s.cat] || {}).label) || "") + "</small></div></div>" +
      (from ? '<div class="sp-price"><small>පටන් ගන්නේ</small><b>' + from + "</b></div>" : "") +
      '<ul class="sp-list">' + (s.includes || []).slice(0, 4).map(x => "<li>" + fill(x) + "</li>").join("") + "</ul>" +
      ((s.tags || []).length ? '<div class="sp-tags">' + s.tags.slice(0, 4).map(t => "<span>" + esc(t) + "</span>").join("") + "</div>" : "") + "</div>";
  }

  /* ---------- building blocks ---------- */
  // the service index (shared with the home page): the one-line text may use {price} placeholders here
  const indexHtml = (cats, items) => window.HXSvcUI.indexHtml(S, cats, items, s => fill(s.short || s.summary));

  function ctaBand(s) {
    const wa = s ? "Hi Hexora! මට " + s.name + " ගැන කතා කරන්න ඕන." : "Hi Hexora! මට project එකක් ගැන කතා කරන්න ඕන.";
    return '<section><div class="wrap"><div class="cta-band rv"><div>' +
      '<h2 class="display">' + (s ? esc(s.name) + " ඕනද?" : "Project එකක් තියෙනවද?") + "</h2>" +
      '<p class="lead">ප්‍රශ්න ටිකකට උත්තර දීලා විනාඩි 2කින් estimate එකක් ගන්න. Quote එකට ගාස්තුවක් නෑ, ඊට පස්සේ තීරණය ඔයාගේ.</p></div>' +
      '<div class="cta-actions"><a class="btn btn-primary" href="' + esc(s ? ctaHref(s) : "start-project.html") + '">Estimate ගන්න</a>' +
      '<a class="btn btn-wa" data-wa-link="' + esc(wa) + '" href="https://wa.me/' + esc((C.whatsapp || "").replace(/\D/g, "")) + '" target="_blank" rel="noopener">WhatsApp කරන්න</a></div>' +
      "</div></div></section>";
  }

  /* ---------- one service ---------- */
  function detailHtml(s) {
    const cat = S.categories[s.cat];
    const others = inCat(s.cat).filter(x => x !== s);
    // a package price has no urgent surcharge and a monthly plan is prepaid: the shared FAQ lines that say otherwise are left out there
    const pk = showPk(s) && C.packagesFixedLkr, monthly = pk && pkCat(s) === "maint";
    const faq = (s.faq || []).concat((S.commonFaq || []).filter(f => !(pk && /\{urgent\}/.test(f.a)) && !(monthly && /\{advance\}/.test(f.a))));
    return '<section class="svc-hero"><div class="wrap svc-hero-grid">' +
        '<div class="svc-hero-copy">' +
          '<ol class="crumbs fade-up" style="--d:80ms"><li><a href="index.html">Home</a></li><li><a href="service.html">Services</a></li><li>' + esc(cat.label) + "</li></ol>" +
          '<h1 class="display" data-split style="--d:180ms">' + esc(s.name) + "</h1>" +
          '<p class="lead fade-up" style="--d:500ms">' + fill(s.intro) + "</p>" +
          '<div class="tags fade-up" style="--d:600ms">' + (s.tags || []).map(t => "<span>" + esc(t) + "</span>").join("") + "</div>" +
          '<div class="hero-actions fade-up" style="--d:700ms"><a class="btn btn-primary" href="' + esc(ctaHref(s)) + '">Estimate ගන්න' + arrow + "</a>" +
          '<a class="btn" href="#svc-pricing">Prices බලන්න</a></div>' +
        "</div>" +
        '<div class="svc-stage fade-up" style="--d:300ms"><div class="video-frame">' + stageHtml(s) + "</div></div>" +
      "</div></section>" +

      '<section id="svc-details" class="svc-section" data-tab="ලැබෙන දේවල්"><div class="wrap"><div class="svc-detail">' +
        '<div class="svc-box rv"><span class="eyebrow">මොකද ලැබෙන්නේ</span><h2 class="display">' + "ඔයාට ලැබෙන දේවල්</h2>" +
          '<ul class="inc-list">' + (s.includes || []).map(x => "<li>" + fill(x) + "</li>").join("") + "</ul></div>" +
        '<div class="svc-box rv" style="--rd:1"><span class="eyebrow">වැඩ කරන විදිය</span>' +
          '<ol class="mini-steps">' + (cat.steps || []).map((st, i) => '<li><span class="n">0' + (i + 1) + "</span><div><b>" + esc(st.t) + "</b><p>" + fill(st.d) + "</p></div></li>").join("") + "</ol></div>" +
      "</div></div></section>" +

      '<section id="svc-pricing" class="band" data-tab="Prices"><div class="wrap">' +
        '<div class="section-head rv"><span class="eyebrow">Pricing</span><h2 class="display">' + esc(s.name) + " මිල ගණන්</h2>" +
          (showPk(s) && C.packagesFixedLkr
            ? '<p class="lead">හැම package එකක්ම නියමිත මිලකට. Package එකේ ලියලා තියෙන දේවල් ඒ මිලටම හදලා දෙනවා. ඊට වඩා දෙයක් ඕන නම්, ඒකේ මිල වැඩේ පටන් ගන්න කලින්ම කියනවා.</p></div>'
            : '<p class="lead">මේ පටන් ගන්න මිල. ඔයාට ඕන දේවල් සහ items ගාණ අනුව අවසාන මිල වැඩේ පටන් ගන්න කලින්ම කියනවා.</p></div>') +
        (pricesOf(s).length ? '<div class="prices svc-prices">' + pricesOf(s).map(priceCard).join("") + "</div>" : "") +
        (showPk(s) && window.HXPkg ? '<div class="rv">' + window.HXPkg.html(C, P, pkCat(s), s.pkgKeys) + "</div>" : "") +
      "</div></section>" +

      '<section id="svc-faq" data-tab="FAQ"><div class="wrap faq-wrap">' +
        '<div class="faq-left"><div class="section-head rv"><span class="eyebrow">FAQ</span><h2 class="display">' + esc(s.name) + " ගැන ප්‍රශ්න</h2>" +
          '<p class="lead">උත්තරයක් හම්බුණේ නැත්නම් කෙලින්ම අහන්න, අපේ team එකේ කෙනෙක් ඉක්මනට reply කරනවා.</p></div>' +
          '<div class="faq-side"><button class="btn btn-primary" type="button" data-open-chat>Chat කරන්න</button><a class="btn" href="' + esc(ctaHref(s)) + '">Estimate ගන්න</a></div></div>' +
        '<div class="faq rv">' + faq.map((f, i) => "<details" + (i ? "" : " open") + "><summary>" + esc(f.q) + '</summary><div class="ans"><div><p>' + fill(f.a) + "</p></div></div></details>").join("") + "</div>" +
      "</div></section>" +

      (others.length ? '<section id="svc-more" class="band" data-tab="අනිත් services"><div class="wrap">' +
        '<div class="section-head rv"><span class="eyebrow">' + esc(cat.label) + '</span><h2 class="display">මේ category එකේ අනිත් services</h2></div>' +
        indexHtml([s.cat], others) +
      "</div></section>" : "") +

      ctaBand(s);
  }

  /* ---------- all services ---------- */
  function hubHtml(missing) {
    return '<section class="svc-hero svc-hub"><div class="wrap">' +
      '<div class="section-head">' +
        (missing ? '<div class="form-alert" role="alert">මේ service එක හම්බුණේ නෑ. පහළ list එකෙන් service එකක් තෝරගන්න.</div>' : "") +
        '<ol class="crumbs fade-up" style="--d:80ms"><li><a href="index.html">Home</a></li><li>Services</li></ol>' +
        '<h1 class="display" data-split style="--d:150ms">සියලුම services</h1>' +
        '<p class="lead fade-up" style="--d:450ms">Service එකක් තෝරගන්න. හැම එකකම මොනවද ලැබෙන්නේ, මිල, ගොඩක් අය අහන ප්‍රශ්න තියෙනවා.</p>' +
      "</div>" +
      indexHtml(Object.keys(S.categories)) +
      "</div></section>" + ctaBand(null);
  }

  /* ---------- render ---------- */
  const fromQuery = new URLSearchParams(location.search).get("s");
  const fromHash = location.hash.slice(1);
  const slug = fromQuery || (bySlug(fromHash) ? fromHash : "");
  const cur = slug ? bySlug(slug) : null;
  root.innerHTML = cur ? detailHtml(cur) : hubHtml(!!slug);
  if (window.HXMedia) window.HXMedia.apply(root);
  if (window.HXPkg && window.HXPkg.wire) window.HXPkg.wire(root);
  if (window.HXPkg && window.HXPkg.video && root.querySelector("[data-pkv]")) window.HXPkg.video.preload();
  if (cur && window.HXSecTabs) window.HXSecTabs.init(root);

  document.title = (cur ? cur.name : "Services") + " | Hexora";
  // canonical: one service → its own ?s= address; the plain hub → service.html. An unknown ?s= gets none: it may be a
  // service added in the admin panel whose saved copy has not arrived yet, so it is not declared a copy of the hub.
  // Always the https site, also when the page was opened over http or another host name.
  if (cur || !slug) {
    let canon = $('link[rel="canonical"]');
    if (!canon) { canon = document.createElement("link"); canon.rel = "canonical"; document.head.appendChild(canon); }
    canon.href = SITE + "/service.html" + (cur ? "?s=" + encodeURIComponent(cur.slug) : "");
  }
  const meta = $('meta[name="description"]');
  if (meta && cur) meta.setAttribute("content", cur.name + ": " + cur.summary);
  if (cur) {
    // the share card and search snippet for this service
    const setMeta = (sel, v) => { const m = $(sel); if (m) m.setAttribute("content", v); };
    setMeta('meta[property="og:title"]', cur.name + " | Hexora");
    setMeta('meta[property="og:description"]', cur.summary);
    setMeta('meta[property="og:url"]', SITE + "/service.html?s=" + encodeURIComponent(cur.slug));
    // structured data: this service and the fixed-price packages it lists (LKR)
    try {
      const pk = showPk(cur) ? Object.entries(P.packagesOf(C, pkCat(cur), cur.pkgKeys)) : [];
      const ld = { "@context": "https://schema.org", "@type": "Service", name: cur.name, description: cur.summary, provider: { "@type": "Organization", name: "Hexora" }, areaServed: "LK", url: SITE + "/service.html?s=" + encodeURIComponent(cur.slug) };
      if (pk.length) ld.offers = pk.map(([k, p]) => ({ "@type": "Offer", name: p.label, price: String(p.lkr), priceCurrency: "LKR", url: location.origin + "/start-project.html?package=" + k, description: (p.from ? "Starting price, final by quotation. " : "") + (p.monthly ? "Per month. " : "") + "Development / service fee only; hosting, cloud usage and third-party fees are separate." }));
      const tag = document.createElement("script"); tag.type = "application/ld+json"; tag.textContent = JSON.stringify(ld); document.head.appendChild(tag);
    } catch (e) { /* structured data is optional */ }
  }

  const vid = $(".an-video video", root);
  if (vid && reduce) { vid.removeAttribute("autoplay"); vid.pause(); vid.controls = true; }

  // service.html#slug links (no ?s=) switch service by reloading the page
  window.addEventListener("hashchange", () => {
    const next = location.hash.slice(1);
    if (!fromQuery && next !== slug && bySlug(next)) location.reload();
  });
})();
