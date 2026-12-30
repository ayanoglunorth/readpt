import test from 'node:test';
import assert from 'node:assert';
import DS from '../ds.js';
import '../ocr.js';

// A line of a photographed page: text at row `row` (line height 20, pitch 24), starting at x `left`, ending at `right`.
const L = (text, row, left = 40, right = 360) => ({ text, frame: { left, top: row * 24, right, bottom: row * 24 + 20 } });
const block = (...lines) => ({ lines });

test('lines of one block join into a paragraph, a line-end hyphen is healed', () => {
  const paras = DS.ocrParas([block(L('The old man walked slowly to the har-', 0), L('bour and looked at the boats.', 1, 40, 200))]);
  assert.deepStrictEqual(paras, ['The old man walked slowly to the harbour and looked at the boats.']);
});

test('a blank gap, an indented line and a short sentence-ending line each start a paragraph', () => {
  const paras = DS.ocrParas([block(
    L('First paragraph runs across the whole width', 0), L('and ends here.', 1, 40, 150),
    L('Second one starts after a short last line.', 2),
    L('An indented line opens the third paragraph', 3, 80), L('which continues on the next line of text', 4),
    L('Fourth comes after a blank row.', 6),
  )]);
  assert.deepStrictEqual(paras, [
    'First paragraph runs across the whole width and ends here.',
    'Second one starts after a short last line.',
    'An indented line opens the third paragraph which continues on the next line of text',
    'Fourth comes after a blank row.',
  ]);
});

test('a bare page number at the top or bottom is dropped, ligatures are expanded, empty input gives no paragraphs', () => {
  const paras = DS.ocrParas([block(L('— 42 —', 0), L('The ﬁrst ﬂight left at dawn.', 1), L('Page 43', 2))]);
  assert.deepStrictEqual(paras, ['The first flight left at dawn.']);
  assert.deepStrictEqual(DS.ocrParas([]), []);
  assert.deepStrictEqual(DS.ocrParas([block(L('|', 0))]), []);
});

test('lines from separate blocks are read top to bottom', () => {
  const paras = DS.ocrParas([block(L('Second block comes later on the page.', 5)), block(L('This block is at the top of the page.', 0))]);
  assert.deepStrictEqual(paras, ['This block is at the top of the page.', 'Second block comes later on the page.']);
});
