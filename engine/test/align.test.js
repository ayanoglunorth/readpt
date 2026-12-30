import test from 'node:test';
import assert from 'node:assert';
import DS from '../ds.js';
import '../align.js';

// Deterministic fake book: paragraph lengths from a small LCG. The "translation" is 0.9x as long, with some paragraphs
// joined (i % 17 === 5 with the next) and some split in two (i % 23 === 3).
function fake(n, marks) {
  let s = 7;
  const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  const en = [], tr = [], truth = []; // truth[i] = index in tr that holds the start of en[i]
  for (let i = 0; i < n; i++) {
    if (marks && i % 40 === 0) { en.push(String(i / 40 + 1)); tr.push(String(i / 40 + 1)); truth.push(tr.length - 1); continue; }
    const len = 40 + Math.floor(rnd() * 400);
    en.push('a'.repeat(len));
    truth.push(tr.length);
    if (i % 17 === 5) { const next = 40 + Math.floor(rnd() * 400); tr.push('b'.repeat(Math.round((len + next) * 0.9))); en.push('a'.repeat(next)); truth.push(tr.length - 1); i++; }
    else if (i % 23 === 3) { tr.push('b'.repeat(Math.round(len * 0.45)), 'b'.repeat(Math.round(len * 0.45))); }
    else tr.push('b'.repeat(Math.round(len * 0.9)));
  }
  return { en, tr, truth };
}
const share = (cuts, en, tr, truth) => {
  let ok = 0;
  en.forEach((_, i) => { const [f, t] = DS.alignAt(cuts, 0, i); if (truth[i] >= f && truth[i] < Math.max(t, f + 1)) ok++; });
  return ok / en.length;
};

test('alignParas pairs joined and split paragraphs without drift', () => {
  const { en, tr, truth } = fake(600, false);
  const cuts = DS.alignParas(en, tr);
  assert.deepStrictEqual(cuts.at(-1), [en.length, tr.length]);
  assert.ok(share(cuts, en, tr, truth) > 0.9);
});

test('alignParas with chapter numbers as anchors', () => {
  const { en, tr, truth } = fake(600, true);
  const cuts = DS.alignParas(en, tr);
  assert.deepStrictEqual(cuts.at(-1), [en.length, tr.length]);
  assert.ok(share(cuts, en, tr, truth) > 0.9);
  // each chapter number sits in a group with the same number of the other book
  const [f] = DS.alignAt(cuts, 0, en.indexOf('3'));
  assert.strictEqual(tr[f], '3');
});

test('alignAt is monotone and works from either side', () => {
  const { en, tr } = fake(300, false);
  const cuts = DS.alignParas(en, tr);
  let last = 0;
  for (let j = 0; j < tr.length; j++) {
    const [f, t] = DS.alignAt(cuts, 1, j);
    assert.ok(f >= last && t >= f);
    last = f;
    const [g, h] = DS.alignAt(cuts, 0, Math.min(f, en.length - 1));
    assert.ok(g <= j + 1 && h >= j || h === g);
  }
});

test('alignParas: empty side is null', () => {
  assert.strictEqual(DS.alignParas([], ['x']), null);
});

test('flatten and locate', () => {
  const pages = [['a', 'b'], [], ['c'], ['d', 'e', 'f']];
  const { texts, starts } = DS.flatten(pages);
  assert.deepStrictEqual(texts, ['a', 'b', 'c', 'd', 'e', 'f']);
  assert.deepStrictEqual(starts, [0, 2, 2, 3]);
  assert.deepStrictEqual(DS.locate(starts, 0), [0, 0]);
  assert.deepStrictEqual(DS.locate(starts, 1), [0, 1]);
  assert.deepStrictEqual(DS.locate(starts, 2), [2, 0]);
  assert.deepStrictEqual(DS.locate(starts, 5), [3, 2]);
});
