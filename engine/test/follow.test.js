import test from 'node:test';
import assert from 'node:assert';
import DS from '../ds.js';
import '../follow.js';

const MOBY = `Call me Ishmael. Some years ago, never mind how long precisely, having little or no money in my purse, and nothing particular to interest me on shore, I thought I would sail about a little and see the watery part of the world. It is a way I have of driving off the spleen and regulating the circulation. Whenever I find myself growing grim about the mouth; whenever it is a damp, drizzly November in my soul; whenever I find myself involuntarily pausing before coffin warehouses, and bringing up the rear of every funeral I meet; and especially whenever my hypos get such an upper hand of me, that it requires a strong moral principle to prevent me from deliberately stepping into the street, and methodically knocking people's hats off, then, I account it high time to get to sea as soon as I can.`;

// Deterministic noise: a reader's words as a recognizer might hear them (some dropped, some slightly wrong).
function hearing(words, seed) {
  let s = seed;
  const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  return words.flatMap(w => { const r = rnd(); return r < 0.1 ? [] : r < 0.2 && w.length > 3 ? [w.slice(0, -1)] : [w]; });
}

test('followWords and followIndex normalize like a recognizer', () => {
  assert.deepStrictEqual(DS.followWords("Don't stop, Bill's here!"), ['dont', 'stop', 'bills', 'here']);
  const { words, where } = DS.followIndex(['Hi, Bill.', "It's me"]);
  assert.deepStrictEqual(words, ['hi', 'bill', 'its', 'me']);
  assert.deepStrictEqual(where[3], [1, 5, 2]);
});

test('follower keeps up with a noisy reader, utterance by utterance', () => {
  const { words } = DS.followIndex([MOBY]);
  const f = DS.follower(words);
  for (let from = 0; from + 7 <= words.length; from += 7) {
    const said = hearing(words.slice(from, from + 7), from + 1);
    for (let t = 1; t <= said.length; t++) f.hear(said.slice(0, t).join(' ')); // partial results grow
    assert.ok(Math.abs(f.at - (from + 6)) <= 3, `after word ${from + 6} the follower is at ${f.at}`);
  }
});

test('follower does not jump on a single word and ignores speech that is not in the text', () => {
  const { words } = DS.followIndex([MOBY]);
  const f = DS.follower(words, 10);
  f.hear('the');
  f.hear('banana smoothie recipe tonight');
  assert.strictEqual(f.at, 10);
});

test('a reader who jumps far is found only by the wide search', () => {
  const filler = Array.from({ length: 500 }, (_, i) => 'zorv' + i.toString(36) + 'an');
  const { words } = DS.followIndex([filler.join(' ') + ' ' + MOBY]);
  const f = DS.follower(words, 0);
  f.hear('Some years ago never mind how long');
  assert.strictEqual(f.at, 0);
  f.hear('Some years ago never mind how long', true);
  assert.strictEqual(words[f.at], 'long');
});
