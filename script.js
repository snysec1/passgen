(function () {
  "use strict";

  // ---------- Format ----------
  // [prefix][10-99][lowercase a-z ...]!!   e.g. Hdd28oen!!
  // "!" is the only special character, and it only ever appears as the final "!!".
  var PREFIXES = [
    "Hdd", "Pss", "Krr", "Qxx", "Qpp", "Ftt", "Jaa", "Lmm",
    "Gpp", "Smm", "Bhh", "Vnn", "Mkk", "Trr", "Dpp"
  ];
  var SUFFIX = "!!";
  var LOWER = "abcdefghijklmnopqrstuvwxyz";
  var MIN_LEN = 8, MAX_LEN = 16, STEP = 2, DEFAULT_LEN = 12; // 8, 10, 12, 14, 16
  var HISTORY_LIMIT = 20;

  // ---------- Secure randomness ----------
  if (!window.crypto || typeof window.crypto.getRandomValues !== "function") {
    document.addEventListener("DOMContentLoaded", function () {
      document.getElementById("status").textContent =
        "This browser does not support the Web Crypto API, so passwords cannot be generated safely.";
    });
    return;
  }

  // Unbiased integer in [0, max) using rejection sampling.
  function randomInt(max) {
    var limit = Math.floor(0x100000000 / max) * max;
    var buf = new Uint32Array(1);
    do { window.crypto.getRandomValues(buf); } while (buf[0] >= limit);
    return buf[0] % max;
  }

  // ---------- Generator ----------
  function normaliseLength(n) {
    n = parseInt(n, 10);
    if (isNaN(n)) n = DEFAULT_LEN;
    n = Math.min(MAX_LEN, Math.max(MIN_LEN, n));
    return n - ((n - MIN_LEN) % STEP); // snap down to an allowed even length
  }

  function generate(length) {
    length = normaliseLength(length);
    var prefix = PREFIXES[randomInt(PREFIXES.length)];
    var number = String(10 + randomInt(90)); // 10-99
    var fillerCount = length - prefix.length - number.length - SUFFIX.length;
    var filler = "";
    for (var i = 0; i < fillerCount; i++) filler += LOWER.charAt(randomInt(LOWER.length));
    return prefix + number + filler + SUFFIX;
  }

  // Entropy if an attacker knows the format.
  function bits(length) {
    var log2 = function (n) { return Math.log(n) / Math.LN2; };
    var filler = length - 3 - 2 - SUFFIX.length;
    return log2(PREFIXES.length) + log2(90) + filler * log2(26);
  }

  function rating(b) {
    if (b < 40) return { label: "Weak", color: "var(--bad)" };
    if (b < 60) return { label: "Fair", color: "var(--warn)" };
    return { label: "Good", color: "var(--ok)" };
  }

  // ---------- UI ----------
  document.addEventListener("DOMContentLoaded", function () {
    var $ = function (id) { return document.getElementById(id); };
    var els = {
      output: $("password-output"),
      generate: $("generate-btn"),
      copy: $("copy-btn"),
      status: $("status"),
      range: $("length-range"),
      number: $("length-number"),
      lengthHint: $("length-hint"),
      strengthFill: $("strength-fill"),
      strengthText: $("strength-text"),
      historyList: $("history-list"),
      historyEmpty: $("history-empty"),
      clearHistory: $("clear-history-btn")
    };

    // In-memory state only. Nothing is persisted.
    var state = { length: DEFAULT_LEN, current: "", history: [] };
    var statusTimer = null;

    [els.range, els.number].forEach(function (el) {
      el.min = MIN_LEN; el.max = MAX_LEN; el.step = STEP; el.value = DEFAULT_LEN;
    });
    els.lengthHint.textContent =
      "8, 10, 12, 14 or 16 characters. Format: prefix + 2 digits + lowercase letters + !!";

    function setStatus(msg, kind, persist) {
      els.status.textContent = msg;
      els.status.className = "status" + (kind ? " " + kind : "");
      clearTimeout(statusTimer);
      if (msg && !persist) {
        statusTimer = setTimeout(function () {
          els.status.textContent = "";
          els.status.className = "status";
        }, 2500);
      }
    }

    function setLength(value) {
      state.length = normaliseLength(value);
      els.range.value = els.number.value = state.length;
    }

    function updateStrength() {
      var b = bits(state.length);
      var r = rating(b);
      els.strengthFill.style.width = Math.min(100, (b / 128) * 100) + "%";
      els.strengthFill.style.backgroundColor = r.color;
      els.strengthText.textContent = r.label + " — about " + Math.round(b) +
        " bits of entropy (estimate assumes an attacker knows the format).";
    }

    function renderHistory() {
      els.historyList.textContent = "";
      state.history.forEach(function (pw, i) {
        var li = document.createElement("li");
        var code = document.createElement("code");
        code.textContent = pw;
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn btn-secondary";
        btn.textContent = "Copy";
        btn.setAttribute("aria-label", "Copy password " + (i + 1) + " from history");
        btn.addEventListener("click", function () { copyText(pw); });
        li.appendChild(code);
        li.appendChild(btn);
        els.historyList.appendChild(li);
      });
      var empty = state.history.length === 0;
      els.historyEmpty.hidden = !empty;
      els.clearHistory.disabled = empty;
    }

    function run() {
      var pw = generate(state.length);
      if (pw.length !== state.length) throw new Error("length mismatch");
      state.current = pw;
      els.output.textContent = pw;
      updateStrength();
      state.history.unshift(pw);
      if (state.history.length > HISTORY_LIMIT) state.history.length = HISTORY_LIMIT;
      renderHistory();
    }

    function fallbackCopy(text) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      return ok;
    }

    function copyText(text) {
      if (!text) { setStatus("Nothing to copy yet.", "error"); return; }
      var done = function () { setStatus("Copied to clipboard.", "ok"); };
      var fail = function () {
        if (fallbackCopy(text)) done();
        else setStatus("Couldn't copy automatically. Select the password and copy it manually.", "error", true);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done, fail);
      } else {
        fail();
      }
    }

    els.generate.addEventListener("click", run);
    els.copy.addEventListener("click", function () { copyText(state.current); });
    els.range.addEventListener("input", function () { setLength(els.range.value); run(); });
    els.number.addEventListener("change", function () { setLength(els.number.value); run(); });
    els.number.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); setLength(els.number.value); run(); }
    });
    els.clearHistory.addEventListener("click", function () {
      state.history = [];
      renderHistory();
      setStatus("History cleared.", "ok");
    });

    renderHistory();
    run();
  });
})();
