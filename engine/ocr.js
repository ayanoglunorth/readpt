// Text from a photographed book page (ML Kit blocks) to the paragraph strings the rest of the app uses (DS.buildPages does the same for PDFs).
// Pure; ASCII letter classes only (Hermes has no Unicode property escapes).
import { DS } from './ds.js';

const median = a => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const LIGATURES = { 'ﬁ': 'fi', 'ﬂ': 'fl', 'ﬀ': 'ff', 'ﬃ': 'ffi', 'ﬄ': 'ffl' };

// blocks: [{ lines: [{ text, frame: { left, top, right, bottom } }] }], one page, one column. Returns paragraphs, top to bottom.
// A bare page number on the first or last line is dropped. A paragraph starts after a blank gap, at an indented line, or after a
// short last line that ends a sentence. A word split by a line-end hyphen is joined.
DS.ocrParas = blocks => {
  const lines = (blocks || []).flatMap(b => b.lines || [])
    .map(l => ({ text: String(l.text).replace(/[ﬁﬂﬀﬃﬄ]/g, c => LIGATURES[c]).replace(/\s+/g, ' ').trim(), top: l.frame.top, bottom: l.frame.bottom, left: l.frame.left, right: l.frame.right }))
    .filter(l => /[A-Za-z0-9À-ɏ]/.test(l.text))
    .sort((a, b) => a.top - b.top || a.left - b.left);
  const bare = l => /^[\W_]*(page\s+)?\d{1,4}[\W_]*$/i.test(l.text);
  if (lines.length && bare(lines[0])) lines.shift();
  if (lines.length && bare(lines[lines.length - 1])) lines.pop();
  if (!lines.length) return [];
  const h = median(lines.map(l => l.bottom - l.top)) || 1;
  const lefts = lines.map(l => l.left).sort((a, b) => a - b);
  const margin = lefts[Math.floor(lefts.length * 0.2)];
  const rights = lines.map(l => l.right).sort((a, b) => a - b);
  const edge = rights[Math.floor(rights.length * 0.8)];
  const paras = [];
  lines.forEach((l, i) => {
    const prev = lines[i - 1];
    const fresh = !prev || l.top - prev.bottom > 0.7 * h || l.left - margin > h
      || (/[.!?…”"’']$/.test(prev.text) && prev.right < edge - 3 * h && /^[A-Z“"‘']/.test(l.text));
    if (fresh) paras.push(l.text);
    else paras[paras.length - 1] = /[A-Za-z]-$/.test(paras[paras.length - 1]) && /^[a-z]/.test(l.text) ? paras[paras.length - 1].slice(0, -1) + l.text : paras[paras.length - 1] + ' ' + l.text;
  });
  return paras.filter(p => p.length > 1);
};

export default DS;
