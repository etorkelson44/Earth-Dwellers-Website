/* Earth Dwellers sealed forms (TEST).
   The padlock (public key) below is safe to publish: it can lock answers but never open them.
   The key that opens them lives only in a key file on Erika's own computer.
   How a form is sealed, all inside the visitor's own browser:
   1. Make a one-time key pair for this one form.
   2. Combine it with the padlock (ECDH, P-256) to get a secret only the key file can rebuild.
   3. Turn that into a lock key (HKDF-SHA-256) and lock the answers with it (AES-256-GCM).
   4. Send only: the one-time public half, a random starting number, and the scrambled answers. */
(function () {
  "use strict";

  // Set from Erika's setup code. Empty = the test form is not switched on yet.
  var PADLOCK = { x: "5ScYV9P1HnpO0YnR2Y5z8lLYvQhZAZrMRtY7wuqQ6sA", y: "59LE55hzq2X7OPHQz7i1STVIWoc9MKrduTVEk80dTI0" }; // TEMPORARY throwaway test padlock

  var DROP = "https://xhdbwbsbwxccudnuqwsg.supabase.co/functions/v1/sealed-drop";
  var INFO = new TextEncoder().encode("edrrv-sealed-v1");
  var PAD = 1024;
  var subtle = window.crypto && crypto.subtle;

  function b64u(bytes) {
    var s = "", a = new Uint8Array(bytes);
    for (var i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000));
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function unb64u(s) {
    s = String(s).replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    var bin = atob(s), a = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return a;
  }
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); }
  function sha256hex(text) { return subtle.digest("SHA-256", new TextEncoder().encode(text)).then(hex); }

  // A short name for a padlock, so the form and the key page can be compared by eye.
  function padlockId(pub) {
    return sha256hex("edrrv-padlock:" + pub.x + "." + pub.y).then(function (h) {
      return (h.slice(0, 4) + "-" + h.slice(4, 8) + "-" + h.slice(8, 12)).toUpperCase();
    });
  }

  function importPub(pub) {
    return subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: pub.x, y: pub.y, ext: true }, { name: "ECDH", namedCurve: "P-256" }, false, []);
  }
  function importPriv(jwk) {
    return subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: jwk.x, y: jwk.y, d: jwk.d, ext: true }, { name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]);
  }
  function lockKey(sharedBits, epkRaw, usage) {
    return subtle.importKey("raw", sharedBits, "HKDF", false, ["deriveKey"]).then(function (k) {
      return subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: epkRaw, info: INFO }, k, { name: "AES-GCM", length: 256 }, false, [usage]);
    });
  }

  // Lock any object with a padlock. Returns "ed1.<one-time public half>.<starting number>.<scrambled answers>".
  function seal(obj, pub) {
    pub = pub || PADLOCK;
    if (!subtle) return Promise.reject(new Error("This browser can't lock answers."));
    if (!pub) return Promise.reject(new Error("The test form isn't switched on yet."));
    // Pad with spaces so the length of the scrambled text doesn't hint at how much was written.
    var body = new TextEncoder().encode(JSON.stringify(obj));
    var data = new Uint8Array(body.length + PAD - (body.length % PAD));
    data.fill(32); data.set(body);
    var iv = crypto.getRandomValues(new Uint8Array(12));
    var recipient, eph, epkRaw;
    return importPub(pub).then(function (k) {
      recipient = k;
      return subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
    }).then(function (kp) {
      eph = kp;
      return subtle.exportKey("raw", eph.publicKey);
    }).then(function (raw) {
      epkRaw = new Uint8Array(raw);
      return subtle.deriveBits({ name: "ECDH", public: recipient }, eph.privateKey, 256);
    }).then(function (bits) {
      return lockKey(bits, epkRaw, "encrypt");
    }).then(function (key) {
      return subtle.encrypt({ name: "AES-GCM", iv: iv, additionalData: INFO }, key, data);
    }).then(function (ct) {
      return "ed1." + b64u(epkRaw) + "." + b64u(iv) + "." + b64u(ct);
    });
  }

  // Open sealed text with the private half from a key file.
  function open(sealed, privJwk) {
    var parts = String(sealed).split(".");
    if (parts.length !== 4 || parts[0] !== "ed1") return Promise.reject(new Error("Not sealed text."));
    var epkRaw = unb64u(parts[1]), iv = unb64u(parts[2]), ct = unb64u(parts[3]), mine;
    return importPriv(privJwk).then(function (k) {
      mine = k;
      return subtle.importKey("raw", epkRaw, { name: "ECDH", namedCurve: "P-256" }, false, []);
    }).then(function (theirs) {
      return subtle.deriveBits({ name: "ECDH", public: theirs }, mine, 256);
    }).then(function (bits) {
      return lockKey(bits, epkRaw, "decrypt");
    }).then(function (key) {
      return subtle.decrypt({ name: "AES-GCM", iv: iv, additionalData: INFO }, key, ct);
    }).then(function (pt) {
      return JSON.parse(new TextDecoder().decode(pt));
    });
  }

  // Make a brand-new key file (on this computer only) and the setup code to send.
  function makeKeyFile() {
    var file;
    return subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]).then(function (kp) {
      return subtle.exportKey("jwk", kp.privateKey);
    }).then(function (jwk) {
      var pass = b64u(crypto.getRandomValues(new Uint8Array(32)));
      file = {
        what: "Earth Dwellers answer key (TEST). Keep it private. It opens answers from the test form. If it is lost, those answers can never be opened.",
        kind: "edrrv-answer-key", v: 1, made: new Date().toISOString(),
        key: { kty: "EC", crv: "P-256", x: jwk.x, y: jwk.y, d: jwk.d },
        pass: pass
      };
      return Promise.all([padlockId(jwk), sha256hex(pass)]);
    }).then(function (r) {
      file.padlockId = r[0];
      var setup = "EDSETUP1." + b64u(new TextEncoder().encode(JSON.stringify({ x: file.key.x, y: file.key.y, h: r[1] })));
      return { file: file, setup: setup };
    });
  }

  function readKeyFile(text) {
    var f = JSON.parse(text);
    if (!f || f.kind !== "edrrv-answer-key" || !f.key || !f.key.d || !f.pass) throw new Error("That isn't an Earth Dwellers answer key file.");
    return f;
  }

  function call(body) {
    return fetch(DROP, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store" })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok || !j.ok) throw new Error(j.error || ("The drop box answered " + r.status));
          return j;
        });
      });
  }

  window.EDSeal = {
    padlock: function () { return PADLOCK; },
    padlockId: padlockId, seal: seal, open: open, makeKeyFile: makeKeyFile, readKeyFile: readKeyFile,
    send: function (sealed) { return call({ action: "send", sealed: sealed }); },
    read: function (pass) { return call({ action: "read", pass: pass }); },
    remove: function (pass, ids) { return call({ action: "delete", pass: pass, ids: ids }); },
    supported: !!(subtle && window.TextEncoder && window.fetch)
  };
})();
