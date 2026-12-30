// Book text helpers: quiz words from page text (beyond the CEFR lists), words and sentences of a paragraph, page range clamp.
// Needs vocab.js, words-en.js, freq-en.js and freq-big.js. Pure; ASCII letter classes only, because Hermes lacks the Unicode word segmenter and property escapes.
import { DS } from './ds.js';

let bigMap = null;
const bigRank = w => (bigMap ||= new Map(DS.BIG_EN.split(' ').map((x, i) => [x, i + 1]))).get(w);
const bigLevel = r => DS.BIG_CUTS.filter(c => r >= c).length;

// {word, rank} for a book token: CEFR level when the word is in the CEFR lists, else the level of its place in the long
// frequency list (index 0..5 as in DS.LEVELS). null when the word is not an English word we know.
DS.bookHeadword = token => {
  const w = String(token).toLowerCase().replace(/[’‘]/g, "'").replace(/'s$/, '');
  const cefr = DS.headword(w);
  if (cefr) return cefr;
  if (bigRank(w)) return { word: w, rank: bigLevel(bigRank(w)) };
  let best = null;
  for (const b of DS.baseForms(w, false)) {
    const r = bigRank(b);
    if (r && (!best || r < best.r)) best = { word: b, r };
  }
  return best && { word: best.word, rank: bigLevel(best.r) };
};

const sentenceStart = (t, i) => {
  for (i--; i >= 0 && /[\s"“”‘'(\[—-]/.test(t[i]); i--) if (t[i] === '\n') return true;
  return i < 0 || /[.!?…]/.test(t[i]);
};

// Like DS.pickQuizWords, for book text. A word that never appears in lower case and is capitalized mid-sentence (or at a
// sentence start twice or more) is a name and is skipped.
DS.pickBookWords = (texts, levelRank, vocab, n = 20) => {
  const found = new Map();
  for (const t of texts) {
    for (const m of t.matchAll(DS.WORD_RE)) {
      const h = DS.bookHeadword(m[0]);
      if (!h || h.rank <= levelRank || vocab[h.word]) continue;
      const e = found.get(h.word) || { word: h.word, rank: h.rank, count: 0, lower: 0, capMid: 0, capStart: 0 };
      e.count++;
      if (!/^[A-Z][a-z']/.test(m[0])) e.lower++;
      else if (sentenceStart(t, m.index)) e.capStart++;
      else e.capMid++;
      found.set(h.word, e);
    }
  }
  const real = [...found.values()].filter(e => e.lower || (!e.capMid && e.capStart < 2));
  return DS.rankQuizWords(real.map(({ word, rank, count }) => ({ word, rank, count })), levelRank, n);
};

// The sentence of `texts` a quiz word comes from. One that has the word as it is wins (practice can blank it), else one with
// an inflected form of it; '' when there is none.
DS.wordContext = (texts, word) => {
  let other = '';
  for (const t of texts) {
    for (const m of t.matchAll(DS.WORD_RE)) {
      if (m[0].toLowerCase() === word) return DS.sentenceAt(t, m.index);
      if (!other && DS.bookHeadword(m[0])?.word === word) other = DS.sentenceAt(t, m.index);
    }
  }
  return other;
};

// 1-based page range, ordered and inside the book.
// maxSpan (optional) caps how many pages the range may cover.
DS.clampRange = (from, to, pageCount, maxSpan) => {
  const c = n => Math.max(1, Math.min(n, pageCount));
  const a = c(Math.min(from, to));
  const b = c(Math.max(from, to));
  return [a, maxSpan ? Math.min(b, a + maxSpan - 1) : b];
};

// Index of the last paragraph whose top (ys[i]) is at or above y; 0 when there is none.
DS.paraAt = (ys, y) => Math.max(0, ys.reduce((acc, v, i) => (v <= y ? i : acc), 0));

// [{text, word, start}] covering the whole text: words (letters and inner apostrophes) and what lies between them.
DS.segments = text => {
  const out = [];
  let last = 0;
  for (const m of text.matchAll(DS.WORD_RE)) {
    if (m.index > last) out.push({ text: text.slice(last, m.index), word: false, start: last });
    out.push({ text: m[0], word: true, start: m.index });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), word: false, start: last });
  return out;
};

// The sentence (up to and including its . ! ? ending) that contains character index i.
DS.sentenceAt = (text, i) => {
  let a = i;
  while (a > 0 && !/[.!?]/.test(text[a - 1])) a--;
  let b = i;
  while (b < text.length && !/[.!?]/.test(text[b])) b++;
  return text.slice(a, Math.min(b + 1, text.length)).trim();
};

export default DS;
