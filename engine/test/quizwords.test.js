import test from 'node:test';
import assert from 'node:assert';
import DS from '../index.js';

const texts = ['The harbor was gloomy. A sailor mended the tattered sail near the harbor.'];

test('wordContext: the sentence that has the word itself, so it can be blanked later', () => {
  assert.equal(DS.wordContext(['Ships left the harbors. The harbor was empty.'], 'harbor'), 'The harbor was empty.');
});

test('wordContext: falls back to an inflected form, else empty', () => {
  assert.equal(DS.wordContext(texts, 'tatter'), 'A sailor mended the tattered sail near the harbor.');
  assert.equal(DS.wordContext(texts, 'lantern'), '');
});

test('quizSave: only words with a meaning are saved and marked as learning; the rest are asked again', () => {
  const { words, vocab } = DS.quizSave(['gloomy', 'harbor'], { gloomy: 'kasvetli', harbor: null }, texts, 5);
  assert.deepEqual(words, [{ word: 'gloomy', translation: 'kasvetli', from: 'en', to: 'tr', context: 'The harbor was gloomy.', at: 5 }]);
  assert.deepEqual(vocab, { gloomy: 'l' });
});

test('quizVocab: finishing a quiz only records what was known', () => {
  assert.deepEqual(DS.quizVocab({ known: ['sail'], unknown: ['gloomy'] }), { sail: 'k' });
});
