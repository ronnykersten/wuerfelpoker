// Wertung und optimale Strategie für Würfelpoker.
// Wird im Browser (window.WPSolver) und beim Vorberechnen in Node (tools/build-strategy.js) genutzt.
//
// Ein Spielzustand zwischen zwei Runden ist (mask, u):
//   mask = belegte Felder als Bitmaske (Bit i = CK[i]), u = Summe oben, gedeckelt bei 63.
// strategy.bin enthält für jeden Zustand den Erwartungswert der restlichen Punkte
// bei optimalem Spiel (Uint16, in Hundertstel Punkten), Index (mask << 6) | u.
(function (root) {
'use strict';
const CK = ['1', '2', '3', '4', '5', '6', 'p3', 'p4', 'fh', 'ks', 'gs', 'p5', 'ch'];
const NC = CK.length, FULL = (1 << NC) - 1, SCALE = 100;

function score(k, d) {
  const c = [0, 0, 0, 0, 0, 0, 0]; d.forEach(v => c[v]++);
  const sum = d.reduce((a, b) => a + b, 0);
  const has = s => s.every(v => c[v] > 0);
  if ('123456'.includes(k)) return c[+k] * +k;
  switch (k) {
    case 'p3': return c.some(n => n >= 3) ? sum : 0;
    case 'p4': return c.some(n => n >= 4) ? sum : 0;
    case 'fh': return c.includes(3) && c.includes(2) ? 25 : 0;
    case 'ks': return has([1, 2, 3, 4]) || has([2, 3, 4, 5]) || has([3, 4, 5, 6]) ? 30 : 0;
    case 'gs': return has([1, 2, 3, 4, 5]) || has([2, 3, 4, 5, 6]) ? 40 : 0;
    case 'p5': return c.includes(5) ? 50 : 0;
    case 'ch': return sum;
  }
  return 0;
}

// ---- Würfelkombinationen (sortiert) und Behalte-Varianten ----
function multisets(n) {
  const out = [], cur = [];
  (function rec(min) {
    if (cur.length === n) { out.push(cur.slice()); return; }
    for (let v = min; v <= 6; v++) { cur.push(v); rec(v); cur.pop(); }
  })(1);
  return out;
}
const fact = [1, 1, 2, 6, 24, 120];
function prob(ms) {
  const c = [0, 0, 0, 0, 0, 0, 0]; ms.forEach(v => c[v]++);
  let p = fact[ms.length]; for (let v = 1; v <= 6; v++) p /= fact[c[v]];
  return p / Math.pow(6, ms.length);
}
const key = a => a.join('');

const ROLLS = multisets(5), NR = ROLLS.length;          // 252
const rollIdx = new Map(ROLLS.map((r, i) => [key(r), i]));
const ROLLP = new Float64Array(ROLLS.map(prob));
const KEEPS = [], keepIdx = new Map();
for (let n = 0; n <= 5; n++) for (const k of multisets(n)) { keepIdx.set(key(k), KEEPS.length); KEEPS.push(k); }
const NK = KEEPS.length;                                   // 462

// Übergänge: Behalten k -> Wurf r mit Wahrscheinlichkeit p
const trStart = new Int32Array(NK + 1), trRoll = [], trP = [];
const outBySize = [0, 1, 2, 3, 4, 5].map(n => multisets(n).map(m => [m, prob(m)]));
KEEPS.forEach((k, i) => {
  trStart[i] = trRoll.length;
  for (const [m, p] of outBySize[5 - k.length]) {
    trRoll.push(rollIdx.get(key(k.concat(m).sort((a, b) => a - b)))); trP.push(p);
  }
});
trStart[NK] = trRoll.length;
const TR = Int32Array.from(trRoll), TP = Float64Array.from(trP);

// Für jeden Wurf: alle verschiedenen Teilmengen, die man behalten kann
const subStart = new Int32Array(NR + 1), subs = [];
ROLLS.forEach((r, i) => {
  subStart[i] = subs.length;
  const seen = new Set();
  for (let m = 0; m < 32; m++) {
    const k = keepIdx.get(key(r.filter((_, j) => m >> j & 1)));
    if (!seen.has(k)) { seen.add(k); subs.push(k); }
  }
});
subStart[NR] = subs.length;
const SUB = Int32Array.from(subs);

const SC = new Uint8Array(NR * NC);
ROLLS.forEach((r, i) => CK.forEach((k, c) => { SC[i * NC + c] = score(k, r); }));

// ---- Bausteine der Rückwärtsrechnung ----
// Wert, wenn man mit Wurf r Feld c einträgt: Punkte + ggf. Bonus + Erwartung danach
function pickValue(mask, u, r, c, E) {
  const s = SC[r * NC + c];
  let nu = u, b = 0;
  if (c < 6) { nu = Math.min(63, u + s); if (u < 63 && nu >= 63) b = 35; }
  return s + b + E((mask | 1 << c) << 6 | nu);
}
function w0(mask, u, E, out) {
  for (let r = 0; r < NR; r++) {
    let m = -1;
    for (let c = 0; c < NC; c++) if (!(mask >> c & 1)) { const v = pickValue(mask, u, r, c, E); if (v > m) m = v; }
    out[r] = m;
  }
  return out;
}
function keepValues(W, out) {
  for (let k = 0; k < NK; k++) {
    let s = 0; for (let t = trStart[k]; t < trStart[k + 1]; t++) s += TP[t] * W[TR[t]];
    out[k] = s;
  }
  return out;
}
function bestKeep(KV, out) {
  for (let r = 0; r < NR; r++) {
    let m = -1; for (let t = subStart[r]; t < subStart[r + 1]; t++) { const v = KV[SUB[t]]; if (v > m) m = v; }
    out[r] = m;
  }
  return out;
}

// ---- Vorberechnung (Node) ----
function build(log) {
  const T = new Float64Array((FULL + 1) << 6);
  const E = i => T[i];
  const W = new Float64Array(NR), KV = new Float64Array(NK);
  const upMax = [5, 10, 15, 20, 25, 30];
  for (let mask = FULL - 1; mask >= 0; mask--) {
    let maxU = 0; for (let c = 0; c < 6; c++) if (mask >> c & 1) maxU += upMax[c];
    maxU = Math.min(63, maxU);
    const upDone = (mask & 63) === 63;
    for (let u = 0; u <= 63; u++) {
      if (u > maxU || (upDone && u > 0)) { T[mask << 6 | u] = T[mask << 6 | (upDone ? 0 : maxU)]; continue; }
      w0(mask, u, E, W); keepValues(W, KV); bestKeep(KV, W); keepValues(W, KV); bestKeep(KV, W);
      let s = 0; for (let r = 0; r < NR; r++) s += ROLLP[r] * W[r];
      T[mask << 6 | u] = s;
    }
    if (log && mask % 512 === 0) log(mask);
  }
  return T;
}

// ---- Tipp im Browser ----
// sc: {feld: punkte}, dice: 5 Würfel, left: Würfe übrig (0..2), E(i): Tabellenwert
function advise(sc, dice, left, E) {
  let mask = 0, up = 0;
  CK.forEach((k, c) => { if (k in sc) { mask |= 1 << c; if (c < 6) up += sc[k]; } });
  const u = Math.min(63, up);
  const sorted = dice.slice().sort((a, b) => a - b), r = rollIdx.get(key(sorted));
  const picks = [];
  for (let c = 0; c < NC; c++) if (!(mask >> c & 1)) picks.push({ k: CK[c], pts: SC[r * NC + c], v: pickValue(mask, u, r, c, E) });
  picks.sort((a, b) => b.v - a.v);
  const res = { picks, keeps: null };
  if (left > 0) {
    const W = w0(mask, u, E, new Float64Array(NR)), KV = new Float64Array(NK);
    keepValues(W, KV);
    if (left === 2) { bestKeep(KV, W); keepValues(W, KV); }
    const ks = [];
    for (let t = subStart[r]; t < subStart[r + 1]; t++) ks.push({ keep: KEEPS[SUB[t]], v: KV[SUB[t]] });
    ks.sort((a, b) => b.v - a.v || b.keep.length - a.keep.length);
    res.keeps = ks;
  }
  return res;
}
// Erwartete restliche Punkte vor dem ersten Wurf einer Runde
function expected(sc, E) {
  let mask = 0, up = 0;
  CK.forEach((k, c) => { if (k in sc) { mask |= 1 << c; if (c < 6) up += sc[k]; } });
  return mask === FULL ? 0 : E(mask << 6 | Math.min(63, up));
}

const api = { CK, SCALE, score, build, advise, expected };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.WPSolver = api;
})(typeof self !== 'undefined' ? self : this);
