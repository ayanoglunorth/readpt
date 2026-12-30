// Speech recognition (expo-speech-recognition) for following a reader's voice. Loaded lazily: the package throws on import
// when the installed app binary lacks its native module (Expo Go, a build from before it was added).
import { Platform } from 'react-native';

type Mod = typeof import('expo-speech-recognition').ExpoSpeechRecognitionModule;
let mod: Mod | null | undefined;
const native = (): Mod | null => {
  if (mod === undefined) { try { mod = require('expo-speech-recognition').ExpoSpeechRecognitionModule; } catch { mod = null; } }
  return mod ?? null;
};

export const canListen = () => !!native() && Platform.OS !== 'web';

let subs: { remove: () => void }[] = [];
let want = false;

// Recognition ends by itself after silence or a time limit; while `want` is set it is started again. A burst of restarts means it cannot work.
const FATAL = ['not-allowed', 'service-not-allowed', 'language-not-supported', 'audio-capture'];

/** Starts listening; onText gets the recognizer's text so far for the current utterance. onFail runs once when it cannot go on. */
export async function listen(lang: string, onText: (text: string, final: boolean) => void, onFail: (reason: string) => void): Promise<boolean> {
  const m = native();
  if (!m) return false;
  stop();
  const perm = await m.requestPermissionsAsync();
  if (!perm.granted) return false;
  want = true;
  let restarts: number[] = [];
  let onDevice = m.supportsOnDeviceRecognition(); // dropped once, for a language the phone has no offline model for
  const begin = () => m.start({ lang, interimResults: true, continuous: true, requiresOnDeviceRecognition: onDevice });
  const again = () => {
    if (!want) return;
    const now = Date.now();
    restarts = [...restarts.filter(t => now - t < 10000), now];
    if (restarts.length > 8) { stop(); return onFail('loop'); }
    setTimeout(() => want && begin(), 250);
  };
  subs = [
    m.addListener('result', e => onText(e.results[0]?.transcript ?? '', e.isFinal)),
    m.addListener('end', again),
    m.addListener('error', e => {
      if (e.error === 'language-not-supported' && onDevice) { onDevice = false; return begin(); }
      if (FATAL.includes(e.error)) { stop(); onFail(e.error); }
    }),
  ];
  begin();
  return true;
}

export function stop() {
  want = false;
  subs.forEach(s => s.remove());
  subs = [];
  try { native()?.abort(); } catch { /* nothing was running */ }
}
