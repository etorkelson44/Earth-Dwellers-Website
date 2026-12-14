/* Test form: lock the answers here, then send only the scrambled text. Nothing is saved on this device. */
(function () {
  "use strict";
  var S = window.EDSeal, f = document.getElementById("tf"), btn = document.getElementById("tf-send");
  var status = document.getElementById("tf-status"), sent = document.getElementById("tf-sent");
  var scr = document.getElementById("tf-scrambled"), idLine = document.getElementById("tf-id");
  var LABELS = { volunteer: "I'd like to volunteer", help: "I need some help", give: "I have something to give" };

  function say(text, bad) { status.textContent = text; status.className = "tf-status" + (bad ? " bad" : ""); }

  if (!S || !S.supported) { btn.disabled = true; say("This browser can't lock answers. Please try a newer browser.", true); return; }
  var pub = S.padlock();
  if (!pub) {
    btn.disabled = true;
    say("This test isn't switched on yet. It will work once our key is made.", true);
    idLine.textContent = "";
  } else {
    S.padlockId(pub).then(function (id) { idLine.innerHTML = "Padlock ID: <b></b>. It should match the ID on our key."; idLine.querySelector("b").textContent = id; });
  }

  f.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!pub) return;
    var d = new FormData(f), form = d.get("form");
    if (!form) { say("Please pick what brings you here.", true); return; }
    if (!String(d.get("name") || "").trim() || !String(d.get("contact") || "").trim()) { say("Please add a name and a phone or email. Pretend ones are fine.", true); return; }
    var answers = {};
    ["name", "contact", "language", "when", "more"].forEach(function (k) { answers[k] = String(d.get(k) || "").trim(); });
    var msg = { test: true, form: form, formLabel: LABELS[form], sentAt: new Date().toISOString(), answers: answers };
    btn.disabled = true; sent.hidden = true; say("Locking your answers on this device...");
    var sealed;
    S.seal(msg).then(function (s) {
      sealed = s; say("Locked. Sending the scrambled version...");
      return S.send(s);
    }).then(function () {
      f.reset();
      scr.textContent = sealed;
      sent.hidden = false;
      say("Locked and sent. Thank you for testing!");
    }).catch(function (err) {
      say("That didn't send: " + (err && err.message ? err.message : "please try again") + ". Your answers are still here.", true);
    }).then(function () { btn.disabled = false; msg = answers = null; });
  });
})();
