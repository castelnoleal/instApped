/* instApped builder: changes between two texts.
   Used by Undo and the History list to show which lines a change touched, before and after.
   Line based: the common start and end are skipped, and the middle is matched line by line. */
(function (root) {
  "use strict";
  function split(t) { return String(t == null ? "" : t).replace(/\r\n?/g, "\n").split("\n"); }

  /** Lines that changed between a and b: 1-based line numbers in b (the newer text), plus the removed and added lines. */
  function lines(a, b, max) {
    max = max || 400;
    var A = split(a), B = split(b);
    var s = 0; while (s < A.length && s < B.length && A[s] === B[s]) s++;
    var ea = A.length - 1, eb = B.length - 1;
    while (ea >= s && eb >= s && A[ea] === B[eb]) { ea--; eb--; }
    var midA = A.slice(s, ea + 1), midB = B.slice(s, eb + 1);
    var rows = [];
    for (var c0 = Math.max(0, s - 3); c0 < s; c0++) rows.push({ k: " ", t: B[c0], b: c0 + 1 });
    if (midA.length * midB.length <= max * max) {
      // Longest common lines inside the changed part, so a one-line change in a long block shows as one line.
      var n = midA.length, m = midB.length, L = [];
      for (var i = 0; i <= n; i++) { L.push(new Array(m + 1).fill(0)); }
      for (i = n - 1; i >= 0; i--) for (var j = m - 1; j >= 0; j--) L[i][j] = midA[i] === midB[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
      i = 0; j = 0;
      while (i < n || j < m) {
        if (i < n && j < m && midA[i] === midB[j]) { rows.push({ k: " ", t: midA[i], b: s + j + 1 }); i++; j++; }
        else if (i < n && (j >= m || L[i + 1][j] >= L[i][j + 1])) { rows.push({ k: "-", t: midA[i], b: s + j + 1 }); i++; }
        else { rows.push({ k: "+", t: midB[j], b: s + j + 1 }); j++; }
      }
    } else {
      midA.forEach(function (t) { rows.push({ k: "-", t: t, b: s + 1 }); });
      midB.forEach(function (t, k) { rows.push({ k: "+", t: t, b: s + k + 1 }); });
    }
    for (var c1 = eb + 1; c1 < Math.min(B.length, eb + 4); c1++) rows.push({ k: " ", t: B[c1], b: c1 + 1 });
    var changed = rows.filter(function (r) { return r.k !== " "; });
    var bLines = changed.filter(function (r) { return r.k === "+"; }).map(function (r) { return r.b; });
    var first = changed.length ? changed[0].b : 0, last = bLines.length ? Math.max.apply(null, bLines) : first;
    return {
      same: !changed.length,
      first: first, last: Math.max(first, last),
      added: changed.filter(function (r) { return r.k === "+"; }).length,
      removed: changed.filter(function (r) { return r.k === "-"; }).length,
      rows: rows, before: s
    };
  }

  /** A short view of a change: up to `ctx` unchanged lines around it, long lines shortened. */
  function view(d, opts) {
    opts = opts || {};
    var ctx = opts.context == null ? 2 : opts.context, cap = opts.cap || 60, w = opts.width || 140;
    var out = [], shown = 0;
    var rows = d.rows.slice();
    var firstCh = -1, lastCh = -1;
    rows.forEach(function (r, i) { if (r.k !== " ") { if (firstCh < 0) firstCh = i; lastCh = i; } });
    if (firstCh < 0) return [];
    var from = Math.max(0, firstCh - ctx), to = Math.min(rows.length - 1, lastCh + ctx);
    for (var i = from; i <= to && shown < cap; i++, shown++) {
      var t = rows[i].t;
      if (t.length > w) t = t.slice(0, w) + "\u2026";
      out.push({ k: rows[i].k, t: t, n: rows[i].b });
    }
    if (to - from + 1 > cap) out.push({ k: "\u2026", t: (to - from + 1 - cap) + " more lines", n: 0 });
    return out;
  }

  root.IABuilderDiff = { lines: lines, view: view };
  if (typeof module === "object" && module.exports) module.exports = root.IABuilderDiff;
})(typeof window !== "undefined" ? window : globalThis);
