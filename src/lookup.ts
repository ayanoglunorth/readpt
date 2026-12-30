// Turkish meaning of one English word. Order (DS.translateChain): the Cloudflare model through the Looptions Worker, the phone's own
// translator, then Azure through the same Worker. Only a single word is ever sent, never a sentence.
import { Platform } from 'react-native';
import { DS } from '../engine';
import { getTranslations, putTranslation } from './store';

// Set EXPO_PUBLIC_LOOKUP_URL (see .env.example) to the address of your own translation worker.
const URL = process.env.EXPO_PUBLIC_LOOKUP_URL ?? '';

// Keys are `ai:word` or `ms:word`: the engine asked and the lower-case word. A slow Worker gives way to the next step after 5 s.
const fetcher = DS.limitedFetcher(async (key: string) => {
  const [engine, text] = key.split(':');
  const r = await fetch(URL, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, from: 'en', to: 'tr', engine }), signal: AbortSignal.timeout(5000),
  });
  const j = await r.json();
  if (!j.text) throw new Error(j.error || 'empty');
  return j.text as string;
}, 3);

// Loaded lazily: the package throws on import when the installed app binary lacks its native module (Expo Go, an old build); then everything goes to the Worker.
let native: typeof import('expo-translate-text') | null | undefined;
function engine() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded lazily: throws without the native module
  if (native === undefined) { try { native = require('expo-translate-text'); } catch { native = null; } }
  return native;
}

// On-device engine (Apple Translation on iOS 18+, Google ML Kit on Android). Null when unavailable, model not downloaded yet, or no real translation.
async function onDevice(word: string): Promise<string | null> {
  try {
    const e = engine();
    if (!e) return null;
    const r = await e.onTranslateTask({ input: word, sourceLangCode: 'en', targetLangCode: 'tr' });
    const out = [r.translatedTexts].flat()[0];
    const text = typeof out === 'string' ? out.trim() : '';
    return text && text.toLowerCase() !== word ? text : null;
  } catch { return null; }
}

/** Download the en->tr model ahead of the first lookup (iOS asks the user, Android downloads silently). Safe to call repeatedly; failures are ignored. */
export function prepareOnDevice(): void {
  const e = engine();
  if (!e) return;
  if (Platform.OS === 'ios') e.onPrepareTranslation({ sourceLangCode: 'en', targetLangCode: 'tr' }).catch(() => {});
  else e.onTranslateTask({ input: 'hello', sourceLangCode: 'en', targetLangCode: 'tr' }).catch(() => {});
}

/** Turkish meaning of an English `word`, or null when it cannot be had (offline without the phone's model, quota, unknown). */
export async function lookup(word: string, urgent = false): Promise<string | null> {
  const w = word.toLowerCase();
  const cached = (await getTranslations())[w];
  if (cached) return cached;
  const remote = URL && DS.isSingleWord(w); // copyright: a book is never sent out in pieces larger than one word
  const ask = (engine: 'ai' | 'ms') => async () => (remote ? ((await fetcher.get(`${engine}:${w}`, urgent)) as string) : null);
  const found = await DS.translateChain({ ai: ask('ai'), device: () => onDevice(w), ms: ask('ms') });
  if (!found) return null;
  // The phone's answer is a stand-in: it is not kept, so the better one is asked for again next time.
  if (found.from !== 'device') putTranslation(w, found.text).catch(() => {});
  return found.text;
}
