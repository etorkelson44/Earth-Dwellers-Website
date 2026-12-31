/* Earth Dwellers site kit: language picker, language menu, "Choose your language" bar, phone menu, and Listen buttons.

   Every page loads it in <head>, right after kit/strings.js:
     <link rel="stylesheet" href="kit/kit.css">
     <script src="kit/strings.js"></script><script src="kit/kit.js"></script>
   (with ../ in front on pages one folder down).

   Languages: the same list as the Family Packet Builder. English pages live at the site root. A translated copy of a page
   goes in a folder named after its language code, mirroring the English paths, with <html lang="..."> set to that code:
     /so/            Somali home page
     /so/get-help/   Somali Get Help page
     /fa-af/         Dari home page (folder names are the codes in lower case)
   Nothing here needs to change when a folder is added: the menu checks whether the page exists before going to it,
   and stays on the English page with a short note when it does not. The Family Packet Builder (/packet/) has its own
   translation and its own language menu; it does not read this choice yet (see README.md).

   The choice is kept in this browser only (localStorage "ed-lang"). Nothing is sent anywhere. */
(function () {
  "use strict";

  /* code, name in its own language, English name, script (for fonts) */
  var LANGS = [
    ["en", "English", "English", "latn"], ["es", "Español", "Spanish", "latn"],
    ["so", "Soomaali", "Somali", "latn"], ["fr", "Français", "French", "latn"], ["ar", "العربية", "Arabic", "arab"],
    ["sw", "Kiswahili", "Swahili", "latn"], ["ne", "नेपाली", "Nepali", "deva"], ["vi", "Tiếng Việt", "Vietnamese", "viet"],
    ["zh", "中文", "Chinese", "hans"], ["pt", "Português", "Portuguese", "latn"], ["ht", "Kreyòl ayisyen", "Haitian Creole", "latn"],
    ["am", "አማርኛ", "Amharic", "ethi"], ["ti", "ትግርኛ", "Tigrinya", "ethi"], ["om", "Afaan Oromoo", "Oromo", "latn"],
    ["fa-AF", "دری", "Dari", "arab"], ["ps", "پښتو", "Pashto", "arab"], ["uk", "Українська", "Ukrainian", "cyrl"],
    ["ru", "Русский", "Russian", "cyrl"], ["hmn", "Hmoob", "Hmong", "latn"], ["kar", "ကညီ", "Karen", "mymr"],
    ["my", "မြန်မာ", "Burmese", "mymr"], ["rw", "Ikinyarwanda", "Kinyarwanda", "latn"], ["bs", "Bosanski", "Bosnian", "latx"],
    ["hi", "हिन्दी", "Hindi", "deva"], ["ur", "اردو", "Urdu", "urdu"], ["tl", "Tagalog", "Tagalog", "latn"],
    ["km", "ភាសាខ្មែរ", "Khmer", "khmr"], ["lo", "ລາວ", "Lao", "laoo"], ["ku", "Kurdî", "Kurdish", "latx"], ["ko", "한국어", "Korean", "kore"]
  ];
  var RTL = ["ar", "fa-AF", "ps", "ur"];
  /* phone or browser language tags that point to one of ours */
  var ALIAS = { prs: "fa-AF", fa: "fa-AF", "fa-af": "fa-AF", fil: "tl", mww: "hmn", hnj: "hmn", ksw: "kar", kjp: "kar", pwo: "kar", blk: "kar", ckb: "ku", kmr: "ku", sdh: "ku" };
  /* web fonts for each script, loaded only on pages in that script */
  var FONTS = {
    latx: "family=Paytone+One",
    viet: "family=Paytone+One&family=Space+Mono:ital,wght@0,400;0,700;1,400",
    cyrl: "family=Rubik:wght@800;900&family=IBM+Plex+Mono:ital,wght@0,400;0,700;1,400",
    arab: "family=Lalezar&family=Noto+Kufi+Arabic:wght@700&family=Noto+Sans+Arabic:wght@400;700",
    urdu: "family=Lalezar&family=Noto+Kufi+Arabic:wght@700&family=Noto+Nastaliq+Urdu:wght@400;700",
    ethi: "family=Noto+Sans+Ethiopic:wght@400;700;900",
    deva: "family=Baloo+2:wght@700;800&family=Noto+Sans+Devanagari:wght@400;700",
    mymr: "family=Noto+Sans+Myanmar:wght@400;700;900",
    khmr: "family=Noto+Sans+Khmer:wght@400;700;900",
    laoo: "family=Noto+Sans+Lao:wght@400;700;900",
    hans: "family=Noto+Sans+SC:wght@400;700;900",
    kore: "family=Black+Han+Sans&family=Noto+Sans+KR:wght@400;700"
  };
  var KEY = "ed-lang";

  /* THE SWITCH. true: the first-visit picker, the shared-link bar and the language button show on every page.
     Nothing is translated yet, so choosing a language keeps the page in English and says so in a short note.
     false: turns all three off (the phone menu and the Listen buttons still work). See README.md. */
  if (window.ED_LOCKED) return; /* behind the Coming soon curtain (kit/gate.js) */
  var LANGUAGES = true;

  /* PREVIEW: ?preview=reset forgets the language chosen in this browser, so the picker and bar show again.
     While the switch is off, ?preview=languages shows the language pieces in one browser (remembered)
     and ?preview=off ends that. */
  (function () { try {
    var q = new URLSearchParams(location.search).get("preview");
    if (q === "languages" || q === "reset") localStorage.setItem("ed-preview", "languages");
    if (q === "reset") { localStorage.removeItem("ed-lang"); sessionStorage.removeItem("ed-bar-off"); for (var i = sessionStorage.length - 1; i >= 0; i--) { var k = sessionStorage.key(i); if (k && k.indexOf("ed-notyet-") === 0) sessionStorage.removeItem(k); } }
    if (q === "off") { localStorage.removeItem("ed-preview"); localStorage.removeItem("ed-lang"); }
    if (localStorage.getItem("ed-preview") === "languages") LANGUAGES = true;
  } catch (e) {} })();

  var doc = document, html = doc.documentElement;
  var me = doc.currentScript;
  var ROOT = me && me.src ? me.src.replace(/kit\/kit\.js(\?.*)?$/, "") : location.origin + "/";

  function find(code) { if (!code) return null; var c = String(code).toLowerCase(); for (var i = 0; i < LANGS.length; i++) if (LANGS[i][0].toLowerCase() === c) return LANGS[i]; return null; }
  function canon(tag) {
    if (!tag) return null; var t = String(tag).replace("_", "-").toLowerCase();
    if (ALIAS[t]) return ALIAS[t]; var f = find(t); if (f) return f[0];
    var base = t.split("-")[0]; if (ALIAS[base]) return ALIAS[base]; f = find(base); return f ? f[0] : null; }
  function folder(code) { return code === "en" ? "" : code.toLowerCase() + "/"; }
  function isRtl(code) { return RTL.indexOf(code) >= 0; }
  function getSaved() { try { return canon(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function setSaved(code) { try { localStorage.setItem(KEY, code); } catch (e) {} }
  function sess(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) {} return null; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  var pageLang = canon(html.lang) || "en";
  var saved = LANGUAGES ? getSaved() : null;

  /* READ ALOUD: the speaker buttons stay hidden until a visitor turns on the "Read aloud" switch at the top.
     The choice is kept in this browser ("ed-read"). */
  var READ = "ed-read";
  function readOn() { try { return localStorage.getItem(READ) === "1"; } catch (e) { return false; } }
  if (readOn()) html.classList.add("kit-read-on");
  /* path of this page below the site root, without a language folder */
  var rootPath = new URL(ROOT).pathname;
  var rest = location.pathname.indexOf(rootPath) === 0 ? location.pathname.slice(rootPath.length) : location.pathname.replace(/^\//, "");
  var first = rest.split("/")[0];
  if (first && find(first) && first !== "en" && rest.indexOf("/") > 0) rest = rest.slice(first.length + 1);
  var isHome = rest === "" || rest === "index.html";

  /* set up before the page draws: direction, script fonts, and whether the first-visit picker covers the page */
  if (isRtl(pageLang)) html.dir = "rtl";
  var script = (find(pageLang) || LANGS[0])[3];
  html.setAttribute("data-kit-script", script);
  if (FONTS[script]) { var fl = doc.createElement("link"); fl.rel = "stylesheet"; fl.href = "https://fonts.googleapis.com/css2?" + FONTS[script] + "&display=swap"; doc.head.appendChild(fl); }
  if (LANGUAGES) html.classList.add("kit-langs");
  var firstVisit = LANGUAGES && !saved && isHome;
  if (firstVisit) html.classList.add("kit-picking");

  /* interface labels: the chosen language, then English (see strings.js) */
  function S(k, lang, vars) {
    var all = window.EDKIT_STRINGS || {}, l = lang || saved || pageLang;
    var v = (all[l] && all[l][k]) || (all.en && all.en[k]) || k;
    if (vars) for (var n in vars) v = v.replace("{" + n + "}", vars[n]);
    return v; }
  function hasS(k, lang) { var all = window.EDKIT_STRINGS || {}; return !!(all[lang] && all[lang][k]); }

  /* the phone's own languages, in its order of preference, that we have */
  function phoneLangs() {
    var tags = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""]), out = [];
    for (var i = 0; i < tags.length; i++) { var c = canon(tags[i]); if (c && out.indexOf(c) < 0) out.push(c); }
    return out; }

  /* names of every language, each in its own script: one small font file holding just these letters */
  var namesFontDone = false;
  function namesFont() {
    if (namesFontDone) return; namesFontDone = true;
    var text = LANGS.map(function (l) { return l[1]; }).join("");
    var l = doc.createElement("link"); l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic&family=Noto+Sans+Ethiopic&family=Noto+Sans+Devanagari&family=Noto+Sans+Myanmar&family=Noto+Sans+Khmer&family=Noto+Sans+Lao&family=Noto+Sans+SC&family=Noto+Sans+KR&text=" + encodeURIComponent(text) + "&display=swap";
    doc.head.appendChild(l); }

  /* ---------- icons (drawn to match the Family Packet Builder's) ---------- */
  var I = {
    globe: '<svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="11.5" fill="var(--lav-light)" stroke="currentColor" stroke-width="2.4"/><path d="M15 3.6 C9.6 8.6 9.6 21.4 15 26.4 M15 3.6 C20.4 8.6 20.4 21.4 15 26.4 M4 15 H26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M6.2 9.6 C11 11 19 11 23.8 9.6" fill="none" stroke="var(--orange)" stroke-width="2.2" stroke-linecap="round"/></svg>',
    spk: '<svg class="kit-ico" viewBox="0 0 34 30" aria-hidden="true"><path d="M3.2 11.3 L9.6 10.8 L17.3 4.1 L17.9 26.2 L9.9 19.6 L3.4 19.9 Z" fill="var(--lav)" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/><path d="M22.2 10.4 C24.6 12.6 24.7 17.3 22.3 19.9" fill="none" stroke="var(--orange)" stroke-width="2.8" stroke-linecap="round"/><path d="M26.4 6.3 C31.4 10.9 31.3 19.6 26.6 24.1" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
    stop: '<svg class="kit-ico" viewBox="0 0 34 30" aria-hidden="true"><path d="M8.3 6.2 L25.9 5.7 L26.4 23.8 L8.1 24.3 Z" fill="var(--orange)" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/></svg>',
    pause: '<svg class="kit-ico" viewBox="0 0 34 30" aria-hidden="true"><path d="M9.5 6 L14.6 5.8 L14.9 24.2 L9.7 24.4 Z M19.3 5.8 L24.5 6 L24.3 24.4 L19.1 24.2 Z" fill="var(--lav)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/></svg>',
    play: '<svg class="kit-ico" viewBox="0 0 34 30" aria-hidden="true"><path d="M10.4 5.2 L26.2 15 L10.1 24.9 Z" fill="var(--lav)" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/></svg>',
    x: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 4.2 L15.6 15.7 M15.4 4.4 L4.3 15.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>',
    check: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.6 10.6 L8.2 15 L16.6 4.8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    home: '<svg viewBox="0 0 32 30" aria-hidden="true"><path d="M3.4 14.2 L16 3.6 L28.7 14.4" fill="var(--red)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><path d="M7 13.4 L7.3 26.4 L24.8 26.2 L25.1 13.6" fill="var(--lav-light)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><path d="M13.4 26.3 L13.5 19.2 L18.6 19.1 L18.7 26.3" fill="var(--orange)" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/></svg>',
    help: '<svg viewBox="0 0 32 30" aria-hidden="true"><path d="M16 26.4 C9 21.2 3.6 16.6 3.8 10.6 C4 6.6 7.1 4.1 10.4 4.2 C12.9 4.3 14.8 5.8 16 8.1 C17.2 5.8 19.1 4.3 21.6 4.2 C24.9 4.1 28 6.6 28.2 10.6 C28.4 16.6 23 21.2 16 26.4 Z" fill="var(--red)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/></svg>',
    contribute: '<svg viewBox="0 0 32 30" aria-hidden="true"><path d="M16 27 L16.2 14.4" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M16.1 15.6 C10.6 16.2 6.4 12.6 6 7.4 C11.6 7 15.6 10.4 16.1 15.6 Z" fill="var(--moss)" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M16.2 12.6 C17.4 7.4 21.6 4.6 26.6 5 C26 10.2 22 13.4 16.2 12.6 Z" fill="var(--moss)" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M9 27.2 L23.2 27" fill="none" stroke="var(--orange)" stroke-width="2.6" stroke-linecap="round"/></svg>',
    app: '<svg viewBox="0 0 32 30" aria-hidden="true"><path d="M9.2 3.4 L22.9 3.2 L23.3 26.8 L9 27 Z" fill="var(--lav-light)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><path d="M11.6 19.6 C12.4 15.4 14.8 10.2 18.4 7.6 C18.2 11.6 19.6 16.2 20.8 19.4 Z" fill="var(--red)" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><path d="M11.2 19.8 L21.2 19.5" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/><circle cx="18.6" cy="7.4" r="1.9" fill="var(--orange)" stroke="currentColor" stroke-width="1.6"/><path d="M14.2 23.6 L18 23.5" fill="none" stroke="var(--orange)" stroke-width="2.2" stroke-linecap="round"/></svg>',
    resources: '<svg viewBox="0 0 32 30" aria-hidden="true"><path d="M16 7.6 C12.4 5.2 8 4.6 3.6 5.4 L3.9 24.4 C8.2 23.6 12.4 24.2 16 26.4 C19.6 24.2 23.8 23.6 28.1 24.4 L28.4 5.4 C24 4.6 19.6 5.2 16 7.6 Z" fill="var(--lav-light)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><path d="M16 7.8 L16 26" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M7.4 10.6 C9.2 10.4 11 10.8 12.6 11.6 M7.4 15 C9.2 14.8 11 15.2 12.6 16" fill="none" stroke="var(--orange)" stroke-width="2.2" stroke-linecap="round"/></svg>'
  };

  /* ---------- choosing a language ---------- */
  function target(code) { return ROOT + folder(code) + rest; }
  function exists(url) {
    var k = "ed-has:" + url, c = sess(k); if (c) return Promise.resolve(c === "1");
    if (location.protocol === "file:" || !window.fetch) return Promise.resolve(false);
    return fetch(url, { method: "HEAD", cache: "no-store" }).then(function (r) { sess(k, r.ok ? "1" : "0"); return r.ok; }).catch(function () { return false; }); }

  function choose(code) {
    saved = code; setSaved(code); closeAll(); refreshButton();
    if (code === pageLang) { html.classList.remove("kit-picking"); return; }
    if (code === "en") { location.assign(target("en")); return; }
    exists(target(code)).then(function (ok) {
      if (ok) { location.assign(target(code)); return; }
      html.classList.remove("kit-picking"); showNotYet(code, true); }); }

  function langButtons(list, cls, current) {
    return list.map(function (c) { var l = find(c);
      return '<button type="button" class="kit-lang ' + (cls || "") + '" data-kit-lang="' + l[0] + '" lang="' + l[0] + '"' + (isRtl(l[0]) ? ' dir="rtl"' : "") + (c === current ? ' aria-current="true"' : "") + '>' +
        '<b>' + esc(l[1]) + '</b>' + (l[1] !== l[2] ? '<span lang="en" dir="ltr">' + esc(l[2]) + '</span>' : "") + (c === current ? '<i class="kit-tick">' + I.check + '</i>' : "") + '</button>'; }).join(""); }
  function allCodes() { return LANGS.map(function (l) { return l[0]; }); }

  /* first visit: the picker covers the page until a language is chosen */
  function showPicker() {
    namesFont();
    var sugg = phoneLangs().filter(function (c) { return c !== "en"; });
    if (pageLang !== "en" && sugg.indexOf(pageLang) < 0) sugg.unshift(pageLang);
    sugg = sugg.slice(0, 2);
    var subs = ["es"].concat(sugg).filter(function (c, i, a) { return a.indexOf(c) === i && hasS("choose", c); });
    var el = doc.createElement("div"); el.className = "kit-picker"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "kit-pick-h");
    el.innerHTML = '<div class="kit-pick-in">' +
      '<img class="kit-pick-wm" src="' + ROOT + 'img/wordmark.webp" alt="Earth Dwellers of the Red River Valley" width="150" height="88">' +
      '<div class="kit-pick-top"><div><h1 id="kit-pick-h" lang="en">' + esc(S("choose", "en")) + '</h1>' +
      subs.map(function (c) { return '<p class="kit-pick-sub" lang="' + c + '">' + esc(S("choose", c)) + '</p>'; }).join("") + '</div>' +
      '<img class="kit-pick-gnome" src="' + ROOT + 'img/gnome.webp" alt="" width="90" height="179"></div>' +
      (sugg.length ? '<p class="kit-cap" lang="en">' + esc(S("fromPhone", "en")) + '</p><div class="kit-sugg">' + langButtons(sugg, "kit-big") + '</div>' : "") +
      '<p class="kit-cap" lang="en">' + esc(S("allLangs", "en")) + '</p><div class="kit-grid">' + langButtons(allCodes()) + '</div>' +
      '<p class="kit-pick-note" lang="en">' + I.globe + '<span>' + esc(S("changeLater", "en")) + '</span></p></div>';
    doc.body.appendChild(el);
    var b = el.querySelector(".kit-lang"); if (b) b.focus({ preventScroll: true }); }

  /* shared link, no language chosen yet (or a translation of this page exists in the chosen one): a bar at the top */
  function showBar(firstCode) {
    namesFont();
    var lead = firstCode || phoneLangs()[0] || pageLang;
    var chips = [firstCode].concat(phoneLangs(), [pageLang, "en", "es"]).filter(function (c, i, a) { return c && a.indexOf(c) === i; }).slice(0, 3);
    var el = doc.createElement("div"); el.className = "kit-bar"; el.setAttribute("role", "region"); el.setAttribute("aria-label", S("choose", lead));
    el.innerHTML = '<div class="kit-bar-in"><p class="kit-bar-t" lang="' + (hasS("choose", lead) ? lead : "en") + '">' + I.globe + '<span>' + esc(S("choose", lead)) + '</span></p>' +
      '<div class="kit-chips">' + langButtons(chips, "kit-chip", saved || pageLang) +
      '<button type="button" class="kit-chip kit-more" data-kit-menu="1" aria-haspopup="dialog">' + esc(S("more", lead)) + ' <span aria-hidden="true">▾</span></button></div>' +
      '<button type="button" class="kit-x" data-kit-dismiss="1" aria-label="' + esc(S("close", lead)) + '">' + I.x + '</button></div>';
    doc.body.insertBefore(el, doc.body.firstChild); }

  /* a language whose pages are not ready yet: say so once per visit */
  function showNotYet(code, force) {
    var k = "ed-notyet-" + code; if (!force && sess(k)) return; sess(k, "1");
    var old = doc.querySelector(".kit-bar"); if (old) old.remove();
    var l = find(code), el = doc.createElement("div"); el.className = "kit-bar kit-bar-note"; el.setAttribute("role", "status");
    el.innerHTML = '<div class="kit-bar-in"><p class="kit-bar-t" lang="' + (hasS("notYet", code) ? code : "en") + '">' + I.globe + '<span>' + esc(S("notYet", code, { lang: l[1] })) + '</span></p>' +
      '<button type="button" class="kit-x" data-kit-dismiss="1" aria-label="' + esc(S("close", code)) + '">' + I.x + '</button></div>';
    doc.body.insertBefore(el, doc.body.firstChild); }

  /* the language menu: a sheet from the bottom on phones, a panel under the button on wider screens */
  var lastOpener = null;
  function openMenu(opener) {
    namesFont(); closeMenu(); lastOpener = opener || null;
    var cur = saved || pageLang;
    var back = doc.createElement("div"); back.className = "kit-sheet-back"; back.setAttribute("data-kit-close", "1");
    var el = doc.createElement("div"); el.className = "kit-sheet"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "kit-sheet-h");
    el.innerHTML = '<div class="kit-sheet-head"><h2 id="kit-sheet-h">' + I.globe + '<span>' + esc(S("choose")) + '</span></h2><button type="button" class="kit-x" data-kit-close="1" aria-label="' + esc(S("close")) + '">' + I.x + '</button></div>' +
      '<div class="kit-list">' + langButtons([cur].concat(allCodes().filter(function (c) { return c !== cur; })), "", cur) + '</div>';
    doc.body.appendChild(back); doc.body.appendChild(el); html.classList.add("kit-menu-open");
    var b = el.querySelector('[aria-current="true"]') || el.querySelector(".kit-lang"); if (b) b.focus({ preventScroll: true }); }
  function closeMenu() {
    var s = doc.querySelector(".kit-sheet"), b = doc.querySelector(".kit-sheet-back"); if (s) s.remove(); if (b) b.remove();
    html.classList.remove("kit-menu-open"); if (lastOpener && doc.contains(lastOpener)) lastOpener.focus(); lastOpener = null; }
  function closeAll() { var p = doc.querySelector(".kit-picker"); if (p) p.remove(); var bar = doc.querySelector(".kit-bar"); if (bar) bar.remove(); closeMenu(); }

  /* the language button in the header */
  function refreshButton() {
    doc.querySelectorAll(".kit-langbtn").forEach(function (b) { var l = find(saved || pageLang);
      b.querySelector(".kit-langname").textContent = l[1]; b.querySelector(".kit-langname").lang = l[0];
      b.setAttribute("aria-label", S("language", "en") + ": " + l[2]); }); }
  function setRead(on) {
    try { if (on) localStorage.setItem(READ, "1"); else localStorage.removeItem(READ); } catch (e) {}
    html.classList.toggle("kit-read-on", on);
    var b = doc.querySelector(".kit-readbtn"); if (b) b.setAttribute("aria-checked", on ? "true" : "false");
    if (!on) stopReading(); }
  function buildReadToggle() {
    var top = doc.querySelector(".top .wrap"); if (!top || !doc.querySelector(".kit-say")) return;
    var b = doc.createElement("button"); b.type = "button"; b.className = "kit-readbtn"; b.setAttribute("role", "switch");
    b.setAttribute("aria-checked", readOn() ? "true" : "false"); b.setAttribute("data-kit-read", "1");
    b.innerHTML = I.spk + '<span class="kit-readlabel">' + esc(S("readAloud")) + '</span><span class="kit-track" aria-hidden="true"><span class="kit-knob"></span></span>';
    var lb = top.querySelector(".kit-langbtn"); if (lb) top.insertBefore(b, lb); else top.appendChild(b); }

  function buildButton() {
    var top = doc.querySelector(".top .wrap"); if (!top) return;
    var b = doc.createElement("button"); b.type = "button"; b.className = "kit-langbtn"; b.setAttribute("data-kit-menu", "1"); b.setAttribute("aria-haspopup", "dialog");
    b.innerHTML = I.globe + '<span class="kit-langname"></span><span class="kit-caret" aria-hidden="true">▾</span>';
    top.appendChild(b); refreshButton(); }

  /* ---------- phone menu: the header links become a bar of big buttons at the bottom of the screen ---------- */
  function iconFor(a) { var k = a.getAttribute("data-icon"); if (k && I[k]) return k; var h = a.getAttribute("href") || "";
    return /get-help/.test(h) ? "help" : /contribute/.test(h) ? "contribute" : /resources/.test(h) ? "resources" : /the-app/.test(h) ? "app" : "home"; }
  function buildTabs() {
    var nav = doc.querySelector(".top nav"); if (!nav) return;
    var t = doc.createElement("nav"); t.className = "kit-tabs"; t.setAttribute("aria-label", nav.getAttribute("aria-label") || S("menu"));
    t.innerHTML = Array.prototype.map.call(nav.querySelectorAll("a"), function (a) { var k = iconFor(a);
      return '<a href="' + esc(a.getAttribute("href")) + '" class="kit-tab kit-tab-' + k + '"' + (a.getAttribute("aria-current") ? ' aria-current="page"' : "") + '>' + I[k] + '<span>' + esc(a.textContent) + '</span></a>'; }).join("");
    doc.body.appendChild(t); html.classList.add("kit-has-tabs"); }

  /* ---------- Listen: a speaker button on every section heading reads that section out loud ---------- */
  var SKIP = ".kit-say, [aria-hidden='true'], [data-nolisten], .tile em, img, svg, script, style";
  var sections = [], runId = 0, current = -1, paused = false;
  function flat(el) { var c = el.cloneNode(true); c.querySelectorAll(SKIP).forEach(function (x) { x.remove(); }); return c.textContent.replace(/\s+/g, " ").trim(); }
  /* one piece per paragraph (or tile), so the page can mark the part being read */
  function pieces(el, out) {
    if (el.matches && el.matches(SKIP)) return;
    var cs = getComputedStyle(el), kids = Array.prototype.filter.call(el.children, function (k) { return !k.matches(SKIP); });
    var blockKids = kids.filter(function (k) { return !/^inline/.test(getComputedStyle(k).display) || /flex|grid/.test(cs.display); });
    if (/flex|grid/.test(cs.display) && el.matches("a, .tile")) { var t = kids.map(flat).filter(Boolean).join(". "); if (t) out.push({ el: el, text: t }); return; }
    if (blockKids.length && !el.matches("p, li, h1, h2, h3, h4")) { kids.forEach(function (k) { pieces(k, out); }); return; }
    var tx = flat(el); if (tx) out.push({ el: el, text: tx }); }
  function buildListen() {
    var main = doc.getElementById("main"); if (!main) return;
    Array.prototype.forEach.call(main.querySelectorAll("h1, h2"), function (h) {
      if (h.closest("[data-nolisten]")) return;
      var parts = [{ el: h, text: h.getAttribute("data-listen") || flat(h) }], n = h.nextElementSibling;
      while (n && !/^H[12]$/.test(n.tagName) && !n.querySelector("h1, h2")) { pieces(n, parts); n = n.nextElementSibling; }
      var idx = sections.length, title = flat(h);
      var wrap = doc.createElement("div"); wrap.className = "kit-lh"; var cs = getComputedStyle(h);
      wrap.style.marginTop = cs.marginTop; wrap.style.marginBottom = cs.marginBottom; h.style.margin = "0";
      h.parentNode.insertBefore(wrap, h); wrap.appendChild(h);
      var b = doc.createElement("button"); b.type = "button"; b.className = "kit-say"; b.setAttribute("data-kit-say", idx);
      b.setAttribute("aria-label", S("listenTo") + ": " + title); b.title = S("listen"); b.innerHTML = I.spk; wrap.appendChild(b);
      sections.push({ title: title, parts: parts, btn: b }); }); }

  var VOICE_PREF = /samantha|google us english|aria|jenny|ava|allison|paulina|google español de estados unidos/i;
  function voices() { try { return window.speechSynthesis ? speechSynthesis.getVoices() || [] : []; } catch (e) { return []; } }
  function voiceFor(lang) {
    var vs = voices(), want = lang.toLowerCase(), base = want.split("-")[0];
    var alts = { "fa-af": ["fa-af", "prs", "fa"], kar: ["ksw", "kar"], hmn: ["hmn", "mww"], tl: ["fil", "tl"], ku: ["ku", "kmr", "ckb"] }[want] || [want, base];
    var norm = function (v) { return String(v.lang || "").replace("_", "-").toLowerCase(); };
    if (want === "en") alts = ["en-us", "en-gb", "en"]; if (want === "es") alts = ["es-us", "es-mx", "es-419", "es-es", "es"];
    for (var i = 0; i < alts.length; i++) {
      var m = vs.filter(function (v) { var l = norm(v); return l === alts[i] || l.split("-")[0] === alts[i]; });
      if (m.length) return m.find(function (v) { return VOICE_PREF.test(v.name); }) || m.find(function (v) { return v.localService; }) || m[0]; }
    return null; }
  function waitVoices() { return new Promise(function (res) { if (voices().length || !window.speechSynthesis) return res();
    var done = false, fin = function () { if (!done) { done = true; res(); } }; try { speechSynthesis.addEventListener("voiceschanged", fin, { once: true }); } catch (e) {} setTimeout(fin, 1200); }); }
  function chunks(text) { /* short pieces: some phones stop reading after about 15 seconds of one piece */
    var out = [], parts = text.match(/[^.!?។။።؟]+[.!?។။።؟]*\s*/g) || [text], buf = "";
    parts.forEach(function (p) { if ((buf + p).length > 220 && buf) { out.push(buf.trim()); buf = ""; } buf += p; }); if (buf.trim()) out.push(buf.trim()); return out; }
  function mark(el) { doc.querySelectorAll(".kit-now").forEach(function (e) { e.classList.remove("kit-now"); }); if (el) { el.classList.add("kit-now"); var r = el.getBoundingClientRect(); if (r.top < 80 || r.bottom > innerHeight - 140) el.scrollIntoView({ block: "center", behavior: "smooth" }); } }

  function player(idx, msg) {
    var p = doc.querySelector(".kit-player");
    if (idx < 0) { if (p) p.remove(); return; }
    if (!p) { p = doc.createElement("div"); p.className = "kit-player"; p.setAttribute("role", "region"); p.setAttribute("aria-label", S("reading")); doc.body.appendChild(p); }
    var sec = sections[idx];
    p.innerHTML = msg ? '<p class="kit-pl-t">' + I.spk + '<span>' + esc(msg) + '</span></p><button type="button" class="kit-x" data-kit-stop="1" aria-label="' + esc(S("close")) + '">' + I.x + '</button>' :
      '<p class="kit-pl-t">' + I.spk + '<span><small>' + esc(S("reading")) + '</small> ' + esc(sec.title) + '</span></p>' +
      '<button type="button" class="kit-plbtn" data-kit-pause="1">' + (paused ? I.play + '<span>' + esc(S("resume")) + '</span>' : I.pause + '<span>' + esc(S("pause")) + '</span>') + '</button>' +
      '<button type="button" class="kit-plbtn" data-kit-stop="1">' + I.stop + '<span>' + esc(S("stop")) + '</span></button>'; }

  function setBtn(idx, on) { var s = sections[idx]; if (!s) return; s.btn.innerHTML = on ? I.stop : I.spk; s.btn.classList.toggle("on", on);
    s.btn.setAttribute("aria-label", on ? S("stop") : S("listenTo") + ": " + s.title); s.btn.title = on ? S("stop") : S("listen"); }
  function stopReading() { runId++; try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} if (current >= 0) setBtn(current, false); current = -1; paused = false; mark(null); player(-1); }
  function read(idx) {
    stopReading(); var run = runId, sec = sections[idx], lang = pageLang, name = (find(lang) || LANGS[0])[1];
    current = idx; setBtn(idx, true);
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) { player(idx, S("noVoice", null, { lang: name })); setBtn(idx, false); current = -1; return; }
    waitVoices().then(function () {
      if (run !== runId) return; var v = voiceFor(lang);
      if (!v && lang !== "en") { player(idx, S("noVoice", null, { lang: name })); setBtn(idx, false); current = -1; return; }
      player(idx); var queue = [];
      sec.parts.forEach(function (pt) { chunks(pt.text).forEach(function (c) { queue.push({ el: pt.el, text: c }); }); });
      var left = queue.length;
      queue.forEach(function (q) { var u = new SpeechSynthesisUtterance(q.text); u.lang = v ? v.lang : lang; if (v) u.voice = v;
        u.onstart = function () { if (run === runId) mark(q.el); };
        u.onend = u.onerror = function () { if (--left <= 0 && run === runId) stopReading(); };
        speechSynthesis.speak(u); }); }); }
  function togglePause() { if (current < 0) return; paused = !paused; try { paused ? speechSynthesis.pause() : speechSynthesis.resume(); } catch (e) {} player(current); }

  /* ---------- wiring ---------- */
  doc.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target.closest("button, [data-kit-close]") : null; if (!t) return;
    if (t.hasAttribute("data-kit-lang")) { choose(t.getAttribute("data-kit-lang")); return; }
    if (t.hasAttribute("data-kit-menu")) { openMenu(t); return; }
    if (t.hasAttribute("data-kit-close")) { closeMenu(); return; }
    if (t.hasAttribute("data-kit-dismiss")) { var bar = t.closest(".kit-bar"); if (bar) bar.remove(); sess("ed-bar-off", "1"); return; }
    if (t.hasAttribute("data-kit-read")) { setRead(t.getAttribute("aria-checked") !== "true"); return; }
    if (t.hasAttribute("data-kit-say")) { var i = +t.getAttribute("data-kit-say"); if (i === current) stopReading(); else read(i); return; }
    if (t.hasAttribute("data-kit-pause")) { togglePause(); return; }
    if (t.hasAttribute("data-kit-stop")) { stopReading(); return; } });
  doc.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && doc.querySelector(".kit-sheet")) { closeMenu(); return; }
    if (e.key === "Tab") { var box = doc.querySelector(".kit-sheet") || doc.querySelector(".kit-picker"); if (!box) return;
      var f = box.querySelectorAll("button"); if (!f.length) return; var a = f[0], z = f[f.length - 1];
      if (e.shiftKey && doc.activeElement === a) { z.focus(); e.preventDefault(); } else if (!e.shiftKey && doc.activeElement === z) { a.focus(); e.preventDefault(); } } });
  addEventListener("pagehide", function () { try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} });

  function start() {
    if (LANGUAGES) buildButton();
    buildTabs(); buildListen(); buildReadToggle(); voices();
    if (!LANGUAGES) return;
    if (firstVisit) { showPicker(); return; }
    if (!saved) { if (!sess("ed-bar-off")) showBar(); return; }
    if (saved !== pageLang) exists(target(saved)).then(function (ok) { if (ok) { if (!sess("ed-bar-off")) showBar(saved); } else showNotYet(saved); }); }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", start); else start();

  window.EDKit = { languagesOn: LANGUAGES, languages: LANGS, rtl: RTL, choose: choose, openMenu: openMenu, read: read, stop: stopReading };
})();
