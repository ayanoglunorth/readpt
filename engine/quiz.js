// One pre-reading quiz: a card per word (know / don't know), then a summary. Pure state machine; the screen shows `current`.
// Needs vocab.js for DS.QUIZ_MIN.
import { DS } from './ds.js';
import './vocab.js';

// words: [{word, rank, count}] from DS.pickBookWords. null when there are too few to be worth a quiz.
DS.quizStart = words => {
  if (words.length < DS.QUIZ_MIN) return null;
  const known = [], unknown = [];
  const q = {
    total: words.length, done: false, current: words[0],
    answer(isKnown) {
      if (q.done) return;
      (isKnown ? known : unknown).push(q.current.word);
      const next = words[known.length + unknown.length];
      q.current = next || null;
      q.done = !next;
    },
    skip() { q.done = true; q.current = null; },
    summary: () => ({ known: [...known], unknown: [...unknown] }),
  };
  return q;
};

// The `vocab` entries a finished quiz writes: only what was known ('k'). An unknown word is marked 'l' when it is saved
// (quizSave), so one that was not saved is asked again.
DS.quizVocab = ({ known }) => Object.fromEntries(known.map(w => [w, 'k']));

// Notebook entries and `vocab` marks for the unknown words that have a meaning (translations: word -> meaning or null).
DS.quizSave = (unknown, translations, texts, at) => {
  const words = unknown.filter(w => translations[w]).map(word => ({ word, translation: translations[word], from: 'en', to: 'tr', context: DS.wordContext(texts, word), at }));
  return { words, vocab: Object.fromEntries(words.map(w => [w.word, 'l'])) };
};

export default DS;
