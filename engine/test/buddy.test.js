import test from 'node:test';
import assert from 'node:assert';
import DS from '../ds.js';
import '../buddy.js';

const KEY = 'hey read buddy';

test('wakeFind hears the phrase however a recognizer splits or misspells it, and returns what follows', () => {
  for (const heard of ['hey read buddy', 'Hey, ready buddy!', 'hey red body', 'heyreadbuddy', 'a hey read buddy']) {
    assert.ok(DS.wakeFind(heard, KEY), heard);
  }
  const hit = DS.wakeFind('he sighed. Hey read buddy, how am I doing', KEY);
  assert.strictEqual(hit.rest, 'how am I doing');
});

test('wakeFind ignores ordinary book text that only looks a little like the phrase', () => {
  for (const text of ['the letter was read by everyone', 'hey buddy come here', 'he read the book to his buddy', 'they had already read it']) {
    assert.strictEqual(DS.wakeFind(text, KEY), null, text);
  }
});

test('a short key needs an exact sound match', () => {
  assert.ok(DS.wakeFind('okay buddy', 'okay buddy'));
  assert.ok(DS.wakeFind('okay body', 'okay buddy')); // same sound key
  assert.strictEqual(DS.wakeFind('okay', 'okay buddy'), null);
  assert.strictEqual(DS.wakeFind('hi', 'hi'), null); // keys under 3 letters are refused
});

test('sessionStats rounds minutes and withholds words per minute in the first minute', () => {
  assert.deepStrictEqual(DS.sessionStats({ startedAt: 0, now: 30000, words: 40, questions: 1, saved: 2 }), { minutes: 1, words: 40, wpm: 40, questions: 1, saved: 2 });
  assert.strictEqual(DS.sessionStats({ startedAt: 0, now: 10000, words: 40, questions: 0, saved: 0 }).wpm, null);
  assert.strictEqual(DS.sessionStats({ startedAt: 0, now: 600000, words: 600, questions: 0, saved: 0 }).wpm, 60);
});

test('buddyPrompt carries the question, the numbers and only the text it was given', () => {
  const { system, user } = DS.buddyPrompt({ tone: 'honest', level: 'B1', askLang: 'tr', question: 'nasıl gidiyorum?', heard: 'the old man and the sea', page: '', stats: { minutes: 12, words: 640, wpm: 53, questions: 3, saved: 5 } });
  assert.match(system, /B1/);
  assert.match(system, /Reply in Turkish/);
  assert.match(system, /direct and honest/);
  assert.match(user, /12 min, 640 words read aloud \(about 53 words per minute\), 3 questions asked, 5 words saved today/);
  assert.match(user, /nasıl gidiyorum\?/);
  assert.doesNotMatch(user, /Book passage/);
  assert.match(DS.buddyPrompt({ askLang: 'en', question: 'q', page: 'x'.repeat(3000) }).user, /Book passage[\s\S]*…/);
  assert.match(DS.buddyPrompt({ tone: 'nope', askLang: 'en', question: 'q' }).system, /warm and casual[\s\S]*Reply in English/);
});

test('pickTts tries providers that have a key and quota left, then the phone voice', () => {
  const have = { azure: true, google: true };
  assert.deepStrictEqual(DS.pickTts({}, 100, have), ['azure', 'google', 'device']);
  assert.deepStrictEqual(DS.pickTts({ azure: 479950 }, 100, have), ['google', 'device']);
  assert.deepStrictEqual(DS.pickTts({ azure: 479950, google: 899990 }, 100, have), ['device']);
  assert.deepStrictEqual(DS.pickTts({}, 100, { google: true }), ['google', 'device']);
  assert.deepStrictEqual(DS.pickTts({}, 100, {}), ['device']);
});
