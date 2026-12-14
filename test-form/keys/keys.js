/* Answer key page (TEST). The key file is read into this page's memory only. It is never saved by the page or sent anywhere. */
(function () {
  "use strict";
  var S = window.EDSeal;
  function $(id) { return document.getElementById(id); }
  var keyFile = null, shown = [];
  var NAMES = { name: "Name", contact: "Phone or email", language: "Language", when: "Best time", more: "Tell us more" };

  if (!S || !S.supported) { $("make-btn").disabled = true; $("key-line").textContent = "This browser can't do this. Please try a newer browser."; return; }

  var formPub = S.padlock(), formId = null;
  var ready = formPub ? S.padlockId(formPub).then(function (id) { formId = id; }) : Promise.resolve();
  ready.then(function () {
    if (formId) { $("make-warn").hidden = false; $("make-warn").textContent = "The test form already uses a padlock (ID " + formId + "). If you make a new key, answers locked with the old padlock can only be opened with the old key file."; }
  });

  function useKey(f, from) {
    keyFile = f;
    var line = "Key loaded" + (from ? " from " + from : "") + ". Padlock ID: " + f.padlockId + ".";
    if (formId) line += formId === f.padlockId ? " It matches the test form." : " It does NOT match the test form's padlock (" + formId + "), so it can't open new answers.";
    else line += " The test form isn't using a padlock yet.";
    $("key-line").textContent = line;
    $("read-btn").disabled = false; $("forget-btn").hidden = false;
  }

  $("make-btn").addEventListener("click", function () {
    if (formId && !window.confirm("The test form already has a padlock. Make a new key anyway?")) return;
    $("make-btn").disabled = true;
    S.makeKeyFile().then(function (r) {
      var blob = new Blob([JSON.stringify(r.file, null, 2)], { type: "application/json" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = "earth-dwellers-answer-key-TEST.json";
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
      $("made-id").textContent = r.file.padlockId;
      $("made-code").textContent = r.setup;
      $("made").hidden = false;
      ready.then(function () { useKey(r.file, "the one you just made"); });
    }).catch(function () { $("make-btn").disabled = false; });
  });

  $("copy-btn").addEventListener("click", function () {
    var t = $("made-code").textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () {
      $("copy-btn").textContent = "Copied";
    }, function () {
      var r = document.createRange(); r.selectNodeContents($("made-code"));
      var s = getSelection(); s.removeAllRanges(); s.addRange(r);
      $("copy-btn").textContent = "Selected. Now copy it";
    });
  });

  $("key-file").addEventListener("change", function () {
    var file = this.files && this.files[0];
    if (!file) return;
    file.text().then(function (t) {
      return ready.then(function () { useKey(S.readKeyFile(t), file.name); });
    }).catch(function (e) {
      keyFile = null; $("read-btn").disabled = true;
      $("key-line").textContent = (e && e.message) || "That file couldn't be read.";
    });
    this.value = "";
  });

  function when(iso) {
    var d = new Date(iso);
    return isNaN(d) ? "" : d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  }

  function draw(list) {
    var box = $("answers"); box.textContent = "";
    list.forEach(function (it) {
      var card = document.createElement("article"); card.className = "tf-answer";
      var h = document.createElement("h3");
      var p = document.createElement("p"); p.className = "tf-id";
      if (it.msg) {
        h.textContent = it.msg.formLabel || it.msg.form || "Answer";
        p.textContent = "Arrived " + when(it.at) + (it.msg.test ? " · test" : "");
        var dl = document.createElement("dl");
        Object.keys(NAMES).forEach(function (k) {
          var v = it.msg.answers && it.msg.answers[k];
          if (!v) return;
          var dt = document.createElement("dt"), dd = document.createElement("dd");
          dt.textContent = NAMES[k]; dd.textContent = v; dl.appendChild(dt); dl.appendChild(dd);
        });
        card.appendChild(h); card.appendChild(p); card.appendChild(dl);
      } else {
        h.textContent = "Couldn't open this one";
        p.textContent = "Arrived " + when(it.at) + ". It was locked with a different padlock, or it was changed on the way.";
        card.appendChild(h); card.appendChild(p);
      }
      box.appendChild(card);
    });
  }

  $("read-btn").addEventListener("click", function () {
    if (!keyFile) return;
    $("read-btn").disabled = true; $("read-status").className = "tf-status"; $("read-status").textContent = "Checking the drop box...";
    S.read(keyFile.pass).then(function (r) {
      return Promise.all(r.items.map(function (row) {
        return S.open(row.sealed, keyFile.key).then(function (msg) { return { id: row.id, at: row.created_at, msg: msg }; },
          function () { return { id: row.id, at: row.created_at, msg: null }; });
      }));
    }).then(function (list) {
      shown = list.map(function (x) { return x.id; });
      draw(list);
      var opened = list.filter(function (x) { return x.msg; }).length;
      $("read-status").textContent = list.length ? ("Opened " + opened + " of " + list.length + (list.length === 1 ? " answer." : " answers.")) : "The drop box is empty.";
      $("del-btn").hidden = !list.length;
    }).catch(function (e) {
      $("read-status").className = "tf-status bad";
      $("read-status").textContent = "Couldn't check: " + ((e && e.message) || "please try again") + ".";
    }).then(function () { $("read-btn").disabled = false; });
  });

  $("del-btn").addEventListener("click", function () {
    if (!keyFile || !shown.length) return;
    if (!window.confirm("Delete these " + shown.length + " answers from the drop box? This can't be undone.")) return;
    S.remove(keyFile.pass, shown).then(function (r) {
      $("answers").textContent = ""; shown = []; $("del-btn").hidden = true;
      $("read-status").className = "tf-status"; $("read-status").textContent = "Deleted " + r.deleted + " from the drop box.";
    }).catch(function (e) {
      $("read-status").className = "tf-status bad"; $("read-status").textContent = "Couldn't delete: " + ((e && e.message) || "please try again") + ".";
    });
  });

  $("forget-btn").addEventListener("click", function () {
    keyFile = null; shown = []; $("answers").textContent = ""; $("read-status").textContent = "";
    $("read-btn").disabled = true; $("del-btn").hidden = true; $("forget-btn").hidden = true;
    $("key-line").textContent = "Key put away. This page no longer holds it.";
  });
})();
