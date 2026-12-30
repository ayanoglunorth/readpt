// Follow a reader's voice through text we already have: the words a speech recognizer hears are matched, loosely, to the
// words near the last known position. No language model, no network. Pure; ASCII letters only (Hermes).
import { DS } from './ds.js';

// "Don't stop" -> ['dont', 'stop']: what a recognizer and the book both reduce to.
DS.followWords = text => String(text).toLowerCase().replace(/['’‘]/g, '').match(/[a-z0-9]+/g) || [];

// paras: paragraph strings -> { words, where }: normalized words in reading order and where[i] = [paragraph, start, length] of word i in its paragraph.
DS.followIndex = paras => {
  const words = [], where = [];
  paras.forEach((p, i) => {
    for (const m of p.matchAll(/[A-Za-z0-9]+(?:['’][A-Za-z]+)*/g)) {
      words.push(m[0].toLowerCase().replace(/['’]/g, ''));
      where.push([i, m.index, m[0].length]);
    }
  });
  return { words, where };
};

// One substitution, insertion or deletion apart (and not tiny words, where that is a different word).
const near = (a, b) => {
  if (a.length < 4 || b.length < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const rest = a.length === b.length ? [a.slice(i + 1), b.slice(i + 1)] : a.length > b.length ? [a.slice(i + 1), b.slice(i)] : [a.slice(i), b.slice(i + 1)];
  return rest[0] === rest[1];
};
const sim = (a, b) => (a === b ? 1 : near(a, b) ? 0.7 : 0);

// words: the book's words (DS.followIndex). `at` is the index of the last word the reader has said, -1 before the start.
// hear(transcript): the recognizer's text so far for the current utterance (it may grow or be corrected between calls); it
// matches the last few words against the words just around `at` and moves `at` to the best fit. A reader who jumps far
// away is only found with hear(transcript, true), which searches the whole text and asks for a stronger match.
DS.follower = (words, start = -1) => {
  let at = start;
  return {
    get at() { return at; },
    set(i) { at = i; },
    hear(transcript, wide = false) {
      const h = DS.followWords(transcript);
      const K = Math.min(h.length, 6);
      if (K < (wide ? 4 : 2)) return at;
      const tail = h.slice(-K);
      const lo = wide ? 0 : Math.max(0, at - 30), hi = wide ? words.length - 1 : Math.min(words.length - 1, at + 150);
      let best = -1, bestScore = 0, bestRaw = 0;
      for (let e = lo; e <= hi; e++) {
        let raw = 0;
        for (let k = 0; k < K && e - k >= 0; k++) raw += sim(tail[K - 1 - k], words[e - k]);
        // Ties between repeated phrases go to the nearer place, a step forward cheaper than a step back.
        const score = raw - (e >= at ? 0.004 * (e - at) : 0.03 * (at - e));
        if (score > bestScore) { best = e; bestScore = score; bestRaw = raw; }
      }
      if (best >= 0 && (wide ? bestRaw >= Math.max(3, 0.75 * K) : bestRaw >= Math.max(1.8, 0.5 * K))) at = best;
      return at;
    },
  };
};

export default DS;
