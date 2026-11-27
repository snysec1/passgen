(function () {
  "use strict";

  // ---------- Configuration ----------
  var FAMILIAR_PREFIXES = [
    "Hdd", "Pss", "Krr", "Qxx", "Qpp", "Ftt", "Jaa", "Lmm",
    "Gpp", "Smm", "Bhh", "Vnn", "Mkk", "Trr", "Dpp"
  ];
  var FAMILIAR_SUFFIX = "!!";
  var FAMILIAR_MIN = 8, FAMILIAR_MAX = 16, FAMILIAR_DEFAULT = 12;
  var STANDARD_MIN = 8, STANDARD_MAX = 64, STANDARD_DEFAULT = 20;
  var HISTORY_LIMIT = 20;

  var SETS = {
    upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    lower: "abcdefghijklmnopqrstuvwxyz",
    numbers: "0123456789",
    symbols: "!@#$%^&*()-_=+[]{};:,.<>?/~"
  };
  var AMBIGUOUS = "Il1|O0o";
  var LOWER = SETS.lower;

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
    if (max <= 0 || max > 0x100000000) throw new RangeError("bad range");
    var limit = Math.floor(0x100000000 / max) * max;
    var buf = new Uint32Array(1);
    var x;
    do {
      window.crypto.getRandomValues(buf);
      x = buf[0];
    } while (x >= limit);
    return x % max;
  }

  function pick(str) { return str.charAt(randomInt(str.length)); }

  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = randomInt(i + 1);
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  // ---------- Generators ----------
  function generateFamiliar(length) {
    length = clamp(length, FAMILIAR_MIN, FAMILIAR_MAX);
    var prefix = FAMILIAR_PREFIXES[randomInt(FAMILIAR_PREFIXES.length)];
    var number = String(10 + randomInt(90)); // 10–99
    var fillerCount = length - prefix.length - number.length - FAMILIAR_SUFFIX.length;
    var filler = "";
    for (var i = 0; i < fillerCount; i++) filler += pick(LOWER);
    return prefix + number + filler + FAMILIAR_SUFFIX;
  }

  function stripAmbiguous(str) {
    var out = "";
    for (var i = 0; i < str.length; i++) {
      if (AMBIGUOUS.indexOf(str[i]) === -1) out += str[i];
    }
    return out;
  }

  function activeSets(opts) {
    var keys = ["upper", "lower", "numbers", "symbols"];
    var sets = [];
    keys.forEach(function (k) {
      if (opts[k]) {
        var s = opts.excludeAmbiguous ? stripAmbiguous(SETS[k]) : SETS[k];
        if (s.length) sets.push(s);
      }
    });
    return sets;
  }

  function generateStandard(length, opts) {
    length = clamp(length, STANDARD_MIN, STANDARD_MAX);
    var sets = activeSets(opts);
    if (!sets.length) return null;
    var pool = sets.join("");
    var chars = [];
    // Guarantee one from each selected category (length >= 8 >= 4 categories).
    sets.forEach(function (s) { chars.push(pick(s)); });
    while (chars.length < length) chars.push(pick(pool));
    return shuffle(chars).join("");
  }

  // ---------- Strength estimate (assumes the attacker knows the format) ----------
  function log2(n) { return Math.log(n) / Math.LN2; }

  function familiarBits(length) {
    var filler = length - 3 - 2 - FAMILIAR_SUFFIX.length;
    return log2(FAMILIAR_PREFIXES.length) + log2(90) + filler * log2(26);
  }

  function standardBits(length, opts) {
    var sets = activeSets(opts);
    if (!sets.length) return 0;
    return length * log2(sets.join("").length);
  }

  function rating(bits) {
    if (bits < 40) return { label: "Weak", color: "var(--bad)" };
    if (bits < 60) return { label: "Fair", color: "var(--warn)" };
    if (bits < 80) return { label: "Good", color: "var(--ok)" };
    return { label: "Strong", color: "var(--ok)" };
  }

  // ---------- Helpers ----------
  function clamp(n, lo, hi) {
    n = parseInt(n, 10);
    if (isNaN(n)) n = lo;
    return Math.min(hi, Math.max(lo, n));
  }

  // ---------- UI ----------
  document.addEventListener("DOMContentLoaded", function () {
    var $ = function (id) { return document.getElementById(id); };
    var els = {
      output: $("password-output"),
      generate: $("generate-btn"),
      copy: $("copy-btn"),
      status: $("status"),
      familiar: $("familiar-toggle"),
      familiarDesc: $("familiar-desc"),
      range: $("length-range"),
      number: $("length-number"),
      lengthHint: $("length-hint"),
      standard: $("standard-options"),
      upper: $("opt-upper"),
      lower: $("opt-lower"),
      numbers: $("opt-numbers"),
      symbols: $("opt-symbols"),
      ambiguous: $("opt-ambiguous"),
      strengthFill: $("strength-fill"),
      strengthText: $("strength-text"),
      historyList: $("history-list"),
      historyEmpty: $("history-empty"),
      clearHistory: $("clear-history-btn")
    };

    // In-memory state only. Nothing is persisted.
    var state = {
      familiarLength: FAMILIAR_DEFAULT,
      standardLength: STANDARD_DEFAULT,
      current: "",
      history: []
    };
    var statusTimer = null;

    function isFamiliar() { return els.familiar.checked; }

    function options() {
      return {
        upper: els.upper.checked,
        lower: els.lower.checked,
        numbers: els.numbers.checked,
        symbols: els.symbols.checked,
        excludeAmbiguous: els.ambiguous.checked
      };
    }

    function currentLength() {
      return isFamiliar() ? state.familiarLength : state.standardLength;
    }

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

    function applyMode() {
      var fam = isFamiliar();
      var min = fam ? FAMILIAR_MIN : STANDARD_MIN;
      var max = fam ? FAMILIAR_MAX : STANDARD_MAX;
      [els.range, els.number].forEach(function (el) { el.min = min; el.max = max; el.step = 1; });
      els.range.value = els.number.value = currentLength();
      els.familiarDesc.hidden = !fam;
      els.standard.disabled = fam;
      els.standard.hidden = fam;
      els.lengthHint.textContent = fam
        ? "Familiar: " + FAMILIAR_MIN + "–" + FAMILIAR_MAX + " characters. Format: prefix + 2 digits + lowercase letters + !!"
        : "Standard: " + STANDARD_MIN + "–" + STANDARD_MAX + " characters.";
    }

    function setLength(value) {
      var fam = isFamiliar();
      var len = fam ? clamp(value, FAMILIAR_MIN, FAMILIAR_MAX) : clamp(value, STANDARD_MIN, STANDARD_MAX);
      if (fam) state.familiarLength = len; else state.standardLength = len;
      els.range.value = els.number.value = len;
    }

    function updateStrength() {
      var len = currentLength();
      var bits = isFamiliar() ? familiarBits(len) : standardBits(len, options());
      var r = rating(bits);
      els.strengthFill.style.width = Math.min(100, (bits / 128) * 100) + "%";
      els.strengthFill.style.backgroundColor = r.color;
      els.strengthText.textContent = r.label + " — about " + Math.round(bits) +
        " bits of entropy (estimate assumes an attacker knows the format).";
    }

    function addToHistory(pw) {
      state.history.unshift(pw);
      if (state.history.length > HISTORY_LIMIT) state.history.length = HISTORY_LIMIT;
      renderHistory();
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

    function generate() {
      var len = currentLength();
      var pw = isFamiliar() ? generateFamiliar(len) : generateStandard(len, options());
      if (pw === null) {
        state.current = "";
        els.output.textContent = "";
        els.copy.disabled = true;
        setStatus("Select at least one character type to generate a password.", "error", true);
        updateStrength();
        return;
      }
      if (pw.length !== len) throw new Error("length mismatch");
      state.current = pw;
      els.output.textContent = pw;
      els.copy.disabled = false;
      setStatus("", "");
      updateStrength();
      addToHistory(pw);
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

    // Events
    els.generate.addEventListener("click", generate);
    els.copy.addEventListener("click", function () { copyText(state.current); });

    els.familiar.addEventListener("change", function () { applyMode(); generate(); });

    els.range.addEventListener("input", function () { setLength(els.range.value); generate(); });
    els.number.addEventListener("change", function () { setLength(els.number.value); generate(); });
    els.number.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); setLength(els.number.value); generate(); }
    });

    [els.upper, els.lower, els.numbers, els.symbols, els.ambiguous].forEach(function (el) {
      el.addEventListener("change", generate);
    });

    els.clearHistory.addEventListener("click", function () {
      state.history = [];
      renderHistory();
      setStatus("History cleared.", "ok");
    });

    applyMode();
    renderHistory();
    generate();
  });
})();
