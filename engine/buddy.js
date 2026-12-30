// Reading buddy: spot the call-out phrase in what a recognizer hears, build the prompt for the model, count the session, pick a voice provider.
// Pure; ASCII letters only (Hermes).
import { DS } from './ds.js';

// Sound-alike key: lower-case letters, first letter kept, later vowels dropped, repeats merged. "read buddy" and "red body" both give "rdbd".
const skel = s => {
  const t = String(s).toLowerCase().replace(/[^a-z]/g, '').replace(/ph/g, 'f').replace(/ck/g, 'k').replace(/x/g, 'ks');
  return t.slice(0, 1) + t.slice(1).replace(/[aeiouy]/g, '').replace(/(.)\1+/g, '$1');
};
const lev = (a, b) => {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
};
DS.soundKey = skel;

// Looks for `keyword` in the recognizer's text: 1 to 4 words in a row that sound like it (a recognizer may split or merge words).
// Returns { end, rest } (end: index in `transcript` after the match; rest: what follows it) or null. Only keys of 5+ letters allow one edit.
DS.wakeFind = (transcript, keyword) => {
  const want = skel(keyword);
  if (want.length < 3) return null;
  const toks = [...String(transcript).matchAll(/[A-Za-z']+/g)];
  for (let i = 0; i < toks.length; i++) {
    let s = '';
    for (let j = i; j < Math.min(toks.length, i + 4); j++) {
      s += toks[j][0];
      const k = skel(s);
      if (k === want || (want.length >= 5 && lev(k, want) <= 1)) {
        const end = toks[j].index + toks[j][0].length;
        return { end, rest: transcript.slice(end).replace(/^[\s,.:;!?-]+/, '') };
      }
      if (k.length > want.length + 1) break;
    }
  }
  return null;
};

DS.TONES = {
  friend: 'warm and casual, like a close friend who reads along; light humor is fine',
  honest: 'direct and honest; no flattery; say plainly what goes well and what does not, with one concrete tip',
  coach: 'a motivating coach: energetic, specific praise, one clear next step',
};

// { minutes, words, wpm, questions, saved } for the model; wpm is null in the first minute.
DS.sessionStats = ({ startedAt, now, words, questions, saved }) => {
  const minutes = Math.max(0, Math.round((now - startedAt) / 60000));
  return { minutes, words, wpm: minutes >= 1 ? Math.round(words / minutes) : null, questions, saved };
};

const tail = (s, n) => (s.length > n ? '…' + s.slice(-n) : s);

// { system, user } for one question. askLang 'tr' | 'en' is the language of the question and of the answer.
// heard: what the learner read aloud lately; page: text of the book around the reader, or ''.
DS.buddyPrompt = ({ tone = 'friend', level = 'A2', askLang = 'tr', question, heard = '', page = '', stats }) => {
  const lang = askLang === 'en' ? 'English' : 'Turkish';
  const system = [
    `You are a reading buddy for a ${level} English learner whose native language is Turkish. You sit beside them while they read an English book aloud.`,
    `Tone: ${DS.TONES[tone] ?? DS.TONES.friend}.`,
    `Reply in ${lang}. Your reply is spoken aloud: at most 3 short sentences (about 50 words), plain speech, no markdown, no lists, no emoji.`,
    'About a word: give its meaning in Turkish and one short English example. About how they are doing: use the session numbers honestly and do not inflate them.',
    'Only say what the book says if it is in the passage below; if it is not, say you cannot see that part. Never invent facts about the book.',
  ].join('\n');
  const lines = [];
  if (stats) lines.push(`Session: ${stats.minutes} min, ${stats.words} words read aloud${stats.wpm ? ` (about ${stats.wpm} words per minute)` : ''}, ${stats.questions} questions asked, ${stats.saved} words saved today.`);
  if (page) lines.push(`Book passage near the reader:\n${tail(page, 1200)}`);
  if (heard) lines.push(`The last words the learner read aloud:\n${tail(heard, 400)}`);
  lines.push(`Learner's question: ${question}`);
  return { system, user: lines.join('\n\n') };
};

// Voice providers to try, best first, then the phone's own voice. usage: characters used this month per provider; have: which have a key.
DS.TTS_LIMITS = { azure: 480000, google: 900000 }; // a little under each free monthly allowance
DS.pickTts = (usage, len, have, limits = DS.TTS_LIMITS) =>
  [...['azure', 'google'].filter(p => have[p] && (usage[p] || 0) + len <= limits[p]), 'device'];

export default DS;
