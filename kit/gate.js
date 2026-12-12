/* The curtain: hides the whole site behind a "Coming soon" screen until it is ready.
   Not real security (the files are public); it keeps visitors and search engines out.
   - LOCKED = false opens the site to everyone.
   - Open any page with #unlock=<key> once on a device to see the real site there (remembered).
   - Open any page with #lock to put that device back behind the curtain.
   Only a SHA-256 hash of the key is kept here, never the key itself. */
(function () {
  var LOCKED = true;
  var HASH = "0406c4601bd44d4306a254d18cc26194d6db24dddded9c52cecf04461237cc6c";
  var STORE = "ed-access";

  var doc = document, html = doc.documentElement;
  var me = doc.currentScript;
  var ROOT = me && me.src ? me.src.replace(/kit\/gate\.js(\?.*)?$/, "") : "/";
  function get() { try { return localStorage.getItem(STORE); } catch (e) { return null; } }
  function set(v) { try { if (v) localStorage.setItem(STORE, v); else localStorage.removeItem(STORE); } catch (e) {} }
  function clearHash() { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} }

  var h = location.hash;
  if (h === "#lock") { set(null); clearHash(); }
  var open = !LOCKED || get() === HASH;
  window.ED_LOCKED = !open;

  var m = /^#unlock=([A-Za-z0-9_-]{8,})$/.exec(h);
  if (m && !open && window.crypto && crypto.subtle && window.TextEncoder) {
    crypto.subtle.digest("SHA-256", new TextEncoder().encode(m[1])).then(function (buf) {
      var hex = Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
      clearHash();
      if (hex === HASH) { set(HASH); location.reload(); }
    });
  } else if (m) clearHash();
  if (open) return;

  html.classList.add("ed-locked");
  var st = doc.createElement("style");
  st.textContent =
    "html.ed-locked body > :not(.ed-soon){display:none!important}" +
    "html.ed-locked,html.ed-locked body{margin:0;background:#fcfbf3;color:#531a4a}" +
    ".ed-soon{min-height:100vh;min-height:100dvh;display:grid;place-items:center;padding:28px 20px;box-sizing:border-box;text-align:center;font-family:'Sometype Mono',ui-monospace,'Courier New',monospace;line-height:1.6}" +
    ".ed-soon-in{max-width:460px;display:grid;justify-items:center;gap:18px}" +
    ".ed-soon-word{width:min(260px,70vw);height:auto}" +
    ".ed-soon-art{width:min(130px,34vw);height:auto;filter:drop-shadow(6px 6px 0 #ae9def)}" +
    ".ed-soon h1{margin:0;font-family:'TAY Dumpling','Londrina Solid','Arial Black',Impact,sans-serif;font-weight:400;text-transform:uppercase;letter-spacing:.03em;font-size:clamp(2.2rem,9vw,3.4rem);line-height:1;padding:6px 16px;background:#d1c8f4;border:3px solid #531a4a;border-radius:4px;box-shadow:5px 5px 0 #ec8b21}" +
    ".ed-soon p{margin:0;font-size:1.02rem}";
  (doc.head || html).appendChild(st);

  function show() {
    if (doc.querySelector(".ed-soon")) return;
    var el = doc.createElement("main"); el.className = "ed-soon";
    el.innerHTML = '<div class="ed-soon-in">' +
      '<img class="ed-soon-word" src="' + ROOT + 'img/wordmark.webp" alt="Earth Dwellers of the Red River Valley" width="260" height="151">' +
      '<img class="ed-soon-art" src="' + ROOT + 'img/gnome.webp" alt="" width="130" height="259">' +
      '<h1>Coming soon</h1><p>Our website is almost ready. Please check back soon.</p></div>';
    doc.body.insertBefore(el, doc.body.firstChild);
    doc.title = "Earth Dwellers of the Red River Valley";
  }
  if (doc.body) show(); else doc.addEventListener("DOMContentLoaded", show);
})();
