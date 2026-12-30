// The buddy's voice: Azure neural, then Google Chirp 3 HD, then the phone's own voice (DS.pickTts keeps each inside its free monthly allowance).
// Fixed phrases ("bir bakıyorum") are made once and kept on disk; answers are never kept.
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { Directory, File, Paths } from 'expo-file-system';
import { DS } from '../engine';
import { CFG } from './config';
import { addTtsUsage, getTtsUsage } from './store';
import { speak as deviceSpeak, stop as deviceStop } from './tts';

export type Lang = 'tr' | 'en';
const LOCALE = { tr: 'tr-TR', en: 'en-US' };

let player: AudioPlayer | null = null;
let release: (() => void) | null = null;

/** Stops whatever is playing; the promise of that play() resolves. */
export function stopVoice() {
  release?.();
  deviceStop();
}

function play(source: { uri: string } | number): Promise<void> {
  return new Promise(resolve => {
    release?.();
    const p = createAudioPlayer(source);
    player = p;
    let done = false;
    const finish = () => { if (done) return; done = true; clearTimeout(guard); sub.remove(); try { p.remove(); } catch { /* already gone */ } if (player === p) { player = null; release = null; } resolve(); };
    const sub = p.addListener('playbackStatusUpdate', s => { if (s.didJustFinish) finish(); });
    const guard = setTimeout(finish, 60000); // a player that never reports the end must not hang the conversation
    release = finish;
    p.play();
  });
}

/** The short "tık" that says: I heard you, go ahead. */
export async function tick() {
  try { await setAudioModeAsync({ playsInSilentMode: true }); } catch { /* the sound is only a cue */ }
  void play(require('../assets/sounds/tick.wav'));
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const bytesOf = (b64: string) => Uint8Array.from(atob(b64), c => c.charCodeAt(0));

async function azure(text: string, lang: Lang): Promise<Uint8Array> {
  const r = await fetch(`https://${CFG.azureRegion}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: 'POST',
    headers: { 'Ocp-Apim-Subscription-Key': CFG.azureKey, 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3', 'User-Agent': 'readpt' },
    body: `<speak version='1.0' xml:lang='${LOCALE[lang]}'><voice name='${CFG.azureVoice[lang]}'>${esc(text)}</voice></speak>`,
  });
  if (!r.ok) throw new Error('azure ' + r.status);
  return new Uint8Array(await r.arrayBuffer());
}

async function google(text: string, lang: Lang): Promise<Uint8Array> {
  const r = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': CFG.googleKey },
    body: JSON.stringify({ input: { text }, voice: { languageCode: LOCALE[lang], name: CFG.googleVoice[lang] }, audioConfig: { audioEncoding: 'MP3' } }),
  });
  if (!r.ok) throw new Error('google ' + r.status);
  return bytesOf((await r.json()).audioContent);
}

const dir = () => new Directory(Paths.document, 'voice');
function fileOf(name: string, keep: boolean) {
  const d = keep ? dir() : Paths.cache;
  if (keep && !dir().exists) dir().create();
  return new File(d, name);
}
function save(f: File, bytes: Uint8Array) {
  if (f.exists) f.delete();
  f.create();
  f.write(bytes);
}

/**
 * Says `text` and resolves when it has been said. `keepAs` (a short id for a fixed phrase) keeps the sound on disk and reuses it next time.
 * Never throws: if every cloud voice fails, the phone's voice speaks.
 */
export async function say(text: string, lang: Lang, keepAs?: string): Promise<void> {
  try { await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }); } catch { /* keep going */ }
  const kept = keepAs ? fileOf(`${keepAs}.${lang}.mp3`, true) : null;
  if (kept?.exists) return play({ uri: kept.uri });
  const usage = await getTtsUsage();
  for (const p of DS.pickTts(usage, text.length, { azure: !!CFG.azureKey, google: !!CFG.googleKey })) {
    if (p === 'device') break;
    try {
      const bytes = p === 'azure' ? await azure(text, lang) : await google(text, lang);
      const f = kept ?? fileOf('reply.mp3', false);
      save(f, bytes);
      await addTtsUsage(p, text.length);
      return play({ uri: f.uri });
    } catch { /* try the next voice */ }
  }
  return new Promise(resolve => deviceSpeak(text, { lang: LOCALE[lang], rate: 0.95, onDone: resolve, onStop: resolve }));
}
