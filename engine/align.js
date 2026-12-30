// Paragraph alignment of two editions of one book (English and its translation): Gale-Church length model, banded DP.
// Pure; no Unicode property classes (Hermes). Paragraph lists come from DS.flatten(pages).
import { DS } from './ds.js';

// P(match type), Gale & Church 1993 plus 3-1 and 1-3: translations often join or split dialogue lines.
const MOVES = [[1, 1, 0.89], [1, 0, 0.01], [0, 1, 0.01], [2, 1, 0.045], [1, 2, 0.045], [2, 2, 0.01], [3, 1, 0.005], [1, 3, 0.005]];
const PRIOR_LOG = MOVES.map(m => -Math.log(m[2]));

const erf = x => {
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return x < 0 ? -y : y;
};
// -log P(|delta| this large): a length ratio that is odd for this language pair costs more.
const lengthCost = (l1, l2, c) => {
  if (!l1 && !l2) return 0;
  const d = (l2 - l1 * c) / Math.sqrt(Math.max((l1 + l2 / c) / 2, 1) * 6.8);
  return -Math.log(Math.max(1 - erf(Math.abs(d) / Math.SQRT2), 1e-9));
};

// Cumulative character counts of paragraphs i..j (0-based, half open) in prefix sums s.
function band(sa, sb, a0, a1, b0, b1, c, W) {
  const n = a1 - a0, m = b1 - b0;
  const centre = i => Math.round((i * m) / Math.max(n, 1));
  const w = 2 * W + 1, INF = 1e18;
  const D = new Float64Array((n + 1) * w).fill(INF), K = new Int8Array((n + 1) * w).fill(-1);
  const at = (i, j) => { const o = j - centre(i) + W; return o < 0 || o >= w ? -1 : i * w + o; };
  D[at(0, 0)] = 0;
  for (let i = 0; i <= n; i++) {
    const lo = Math.max(0, centre(i) - W), hi = Math.min(m, centre(i) + W);
    for (let j = lo; j <= hi; j++) {
      const cur = D[at(i, j)];
      if (cur >= INF) continue;
      for (let k = 0; k < MOVES.length; k++) {
        const ni = i + MOVES[k][0], nj = j + MOVES[k][1];
        if (ni > n || nj > m) continue;
        const q = at(ni, nj);
        if (q < 0) continue;
        const v = cur + PRIOR_LOG[k] + lengthCost(sa[a0 + ni] - sa[a0 + i], sb[b0 + nj] - sb[b0 + j], c);
        if (v < D[q]) { D[q] = v; K[q] = k; }
      }
    }
  }
  const cuts = [];
  for (let i = n, j = m; i > 0 || j > 0;) {
    const k = K[at(i, j)];
    if (k < 0) return null; // no path inside the band
    cuts.push([a0 + i, b0 + j]);
    i -= MOVES[k][0]; j -= MOVES[k][1];
  }
  return cuts.reverse();
}

const isMark = t => /^\d{1,3}$/.test(t.trim());
const prefix = list => list.reduce((s, t) => (s.push(s[s.length - 1] + t.length), s), [0]);

// a, b: paragraph strings of the two editions. Returns cuts [[a1, b1], ...] (end of each aligned group, half open; the
// first group starts at [0, 0], the last cut is [a.length, b.length]), or null when no alignment fits.
// Bare-number paragraphs (chapter numbers) that appear in the same order in both books are fixed as anchors,
// which keeps drift from building up and makes the work small; without them one wide band covers the whole book.
DS.alignParas = (a, b) => {
  const n = a.length, m = b.length;
  if (!n || !m) return null;
  const sa = prefix(a), sb = prefix(b), c = sb[m] / sa[n] || 1;
  const ma = a.map((t, i) => (isMark(t) ? i : -1)).filter(i => i >= 0);
  const mb = b.map((t, i) => (isMark(t) ? i : -1)).filter(i => i >= 0);
  const anchored = ma.length > 0 && ma.length === mb.length && ma.every((x, k) => a[x].trim() === b[mb[k]].trim());
  const stops = anchored ? ma.map((x, k) => [x, mb[k]]) : [];
  stops.push([n, m]);
  const cuts = [];
  let pa = 0, pb = 0;
  for (const [ea, eb] of stops) {
    // The segment ends right before the anchor; the anchor paragraphs themselves pair 1-1.
    if (ea > pa || eb > pb) {
      if (ea === pa || eb === pb) cuts.push([ea, eb]);
      else {
        const seg = band(sa, sb, pa, ea, pb, eb, c, anchored ? Math.max(20, Math.ceil(Math.max(ea - pa, eb - pb) * 0.5)) : 100);
        if (!seg) return null;
        cuts.push(...seg);
      }
    }
    if (ea < n) { cuts.push([ea + 1, eb + 1]); pa = ea + 1; pb = eb + 1; }
  }
  return cuts;
};

// Index range [from, to) on the other side for paragraph i of this side. side 0: i is in a, answer in b; side 1: reverse.
// A paragraph that has no partner (a 1-0 group) gives an empty range at the nearest position.
DS.alignAt = (cuts, side, i) => {
  let lo = 0, hi = cuts.length - 1;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (cuts[mid][side] > i) hi = mid; else lo = mid + 1; }
  const prev = lo ? cuts[lo - 1] : [0, 0];
  return [prev[1 - side], cuts[lo][1 - side]];
};

// pages: string[][] -> { texts, starts } where texts is every paragraph in reading order and starts[p] is the index of page p's first paragraph.
DS.flatten = pages => {
  const texts = [], starts = [];
  for (const p of pages) { starts.push(texts.length); texts.push(...p); }
  return { texts, starts };
};

// Flat paragraph index -> [page (0-based), paragraph on that page]. An index past the end gives the last paragraph.
DS.locate = (starts, flat) => {
  let lo = 0, hi = starts.length - 1;
  const f = Math.max(0, flat);
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= f) lo = mid; else hi = mid - 1; }
  return [lo, f - starts[lo]];
};

export default DS;
