// The reading buddy's conversation. The learner reads aloud (recognizer in English); the call-out phrase, or the button, opens a question:
// "tık", the question is heard (in Turkish by default), the model answers, the answer is spoken, and listening goes back to the book.
// Only text is sent to the model, never the voice. While an answer plays the recognizer is off, so the buddy cannot hear itself.
import { useEffect, useRef, useState } from 'react';
import { DS } from '../engine';
import { ask, hasLlm } from './llm';
import { listen, stop as stopListening } from './listen';
import { getWords, type Prefs } from './store';
import { say, stopVoice, tick, type Lang } from './voice';

const clock = { now: () => Date.now(), pick: (n: number) => Math.floor(Math.random() * n) }; // not called while rendering
const keyOf = (p: Prefs) => p.buddyKey?.trim() || 'hey read buddy';

export type Phase = 'off' | 'reading' | 'asking' | 'thinking' | 'speaking';

const STOCK: Record<Lang, string[]> = {
  tr: ['Bir bakıyorum.', 'Tamam, inceliyorum.', 'Hmm, bakalım.'],
  en: ['Let me see.', 'Okay, let me check.', 'Hmm, one moment.'],
};
const WAIT = 8000; // how long to wait for the question after the "tık"

type Ctx = { prefs: Prefs; pages: string[][] | null; page: number; para: number };

export function useBuddy(ctx: Ctx) {
  const [phase, setPhaseState] = useState<Phase>('off');
  const [heard, setHeard] = useState('');
  const [question, setQuestion] = useState('');
  const [reply, setReply] = useState('');
  const [note, setNote] = useState('');
  const phase_ = useRef<Phase>('off');
  const live = useRef(ctx);
  useEffect(() => { live.current = ctx; });
  const on = useRef<(text: string, final: boolean) => void>(() => {}); // what the recognizer's results go to right now
  const s = useRef({ startedAt: 0, words: 0, questions: 0, buffer: '', fol: null as null | { f: ReturnType<typeof DS.follower>; where: number[][]; paras: string[] }, at: -1, timer: 0 as any, q: '' });
  const now = () => phase_.current as Phase; // read after an await: TypeScript would otherwise keep the narrowing from before it
  const setPhase = (p: Phase) => { phase_.current = p; setPhaseState(p); };

  // The follower over the book from the current page on: where in the book the learner is reading, so the model sees that passage.
  const arm = () => {
    const { pages, page, para } = live.current;
    s.current.fol = null;
    if (!pages) return;
    const paras = pages.slice(page - 1, page + 29).flat();
    const idx = DS.followIndex(paras);
    const first = idx.where.findIndex((w: number[]) => w[0] >= para);
    s.current.fol = { f: DS.follower(idx.words, Math.max(first, 0) - 1), where: idx.where, paras };
  };
  const passage = () => {
    const f = s.current.fol;
    if (!f) return '';
    const p = f.f.at >= 0 ? f.where[f.f.at][0] : 0;
    return f.paras.slice(Math.max(0, p - 1), p + 2).join('\n');
  };

  const reading = () => {
    clearTimeout(s.current.timer);
    setPhase('reading');
    const lang = live.current.prefs.lang;
    on.current = onReading;
    listen(lang, (t, f) => on.current(t, f), why => { setNote('Dinleme durdu (' + why + ').'); setPhase('off'); }).then(ok => { if (!ok) { setNote('Mikrofon izni verilmedi.'); setPhase('off'); } });
  };

  const onReading = (text: string, final: boolean) => {
    if (phase_.current !== 'reading') return;
    setHeard(text);
    const hit = DS.wakeFind(text, keyOf(live.current.prefs));
    if (hit) return open(hit.rest, final);
    s.current.fol?.f.hear(text);
    if (final) { s.current.words += DS.followWords(text).length; s.current.buffer = (s.current.buffer + ' ' + text).slice(-600); }
  };

  // The question is open: tell the learner, then hear it. `rest` is what was already said after the call-out phrase.
  const open = (rest: string, final: boolean) => {
    if (phase_.current !== 'reading') return;
    setPhase('asking'); setNote(''); setQuestion(''); setReply('');
    void tick();
    const lang = live.current.prefs.buddyAsk ?? 'tr';
    s.current.timer = setTimeout(() => { setNote('Sorunu duyamadım.'); reading(); }, WAIT + 1500);
    if (lang === 'en') {
      // The same recognizer keeps running: the question is what follows the phrase, in this utterance once it is final, else in the next one.
      if (final && rest.trim()) return void submit(rest.trim());
      on.current = (t, fin) => {
        if (phase_.current !== 'asking') return;
        setHeard(t);
        const w = DS.wakeFind(t, keyOf(live.current.prefs));
        const q = (w ? w.rest : t).trim();
        if (fin && q) void submit(q);
      };
      return;
    }
    // Turkish: the recognizer changes language, so the words said right after the phrase are not used.
    on.current = (t, fin) => { if (phase_.current !== 'asking') return; setHeard(t); if (fin && t.trim()) void submit(t.trim()); };
    void listen('tr-TR', (t, f) => on.current(t, f), why => { setNote('Türkçe tanıma çalışmadı (' + why + '). Ayarlardan soru dilini İngilizce yap.'); reading(); });
  };

  const submit = async (q: string) => {
    if (phase_.current !== 'asking') return;
    clearTimeout(s.current.timer);
    setPhase('thinking'); setQuestion(q);
    stopListening();
    const prefs = live.current.prefs;
    const lang: Lang = prefs.buddyAsk ?? 'tr';
    s.current.questions++;
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const saved = (await getWords()).filter(w => w.at >= today.getTime()).length;
    if (now() !== 'thinking') return; // stopped while the numbers were gathered
    const stats = DS.sessionStats({ startedAt: s.current.startedAt, now: clock.now(), words: s.current.words, questions: s.current.questions, saved });
    const { system, user } = DS.buddyPrompt({ tone: prefs.buddyTone ?? 'friend', level: prefs.level, askLang: lang, question: q, heard: s.current.buffer, page: passage(), stats });
    const abort = new AbortController();
    const cut = setTimeout(() => abort.abort(), 20000);
    // The fixed phrase covers the wait for the model.
    const pick = clock.pick(STOCK[lang].length);
    const filler = say(STOCK[lang][pick], lang, `stock${pick}`);
    let answer = '';
    try { answer = await ask(system, user, abort.signal); } catch (e) { setNote('Cevap alınamadı: ' + (e instanceof Error ? e.message : String(e))); } finally { clearTimeout(cut); }
    await filler;
    if (now() !== 'thinking') return; // stopped meanwhile
    if (answer) { setReply(answer); setPhase('speaking'); await say(answer, lang); }
    if (now() === 'speaking' || now() === 'thinking') reading();
  };

  /** Starts listening to the learner read. */
  const start = () => {
    if (phase_.current !== 'off') return;
    if (!hasLlm()) setNote('Gemini anahtarı yok: .env dosyasına EXPO_PUBLIC_GEMINI_KEY ekle. Sesi dinlerim ama cevap veremem.');
    else setNote('');
    s.current = { ...s.current, startedAt: clock.now(), words: 0, questions: 0, buffer: '' };
    arm();
    reading();
  };
  const stop = () => { clearTimeout(s.current.timer); stopListening(); stopVoice(); setPhase('off'); };
  /** The button: same as saying the call-out phrase. */
  const askNow = () => open('', true);

  useEffect(() => () => { clearTimeout(s.current.timer); stopListening(); stopVoice(); }, []);

  return { phase, heard, question, reply, note, start, stop, askNow };
}
