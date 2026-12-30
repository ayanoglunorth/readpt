// Speech recognition (expo-speech-recognition) for following a reader's voice. Loaded lazily: the package throws on import
// when the installed app binary lacks its native module (Expo Go, a build from before it was added).
import { Platform } from 'react-native';

type Mod = typeof import('expo-speech-recognition').ExpoSpeechRecognitionModule;
let mod: Mod | null | undefined;
const native = (): Mod | null => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded lazily: throws without the native module
  if (mod === undefined) { try { mod = require('expo-speech-recognition').ExpoSpeechRecognitionModule; } catch { mod = null; } }
  return mod ?? null;
};

export const canListen = () => !!native() && Platform.OS !== 'web';

let subs: { remove: () => void }[] = [];
let want = false;

// Recognition ends by itself after silence or a time limit; while `want` is set it is started again. A burst of restarts means it cannot work.
const FATAL = ['not-allowed', 'service-not-allowed', 'language-not-supported', 'audio-capture'];

/**
 * Starts listening; onText gets the recognizer's text so far for the current utterance. onFail runs once when it cannot go on.
 * Recognition runs on the phone only: the reader is reading a book aloud, so its sound must not go to a server.
 */
export async function listen(lang: string, onText: (text: string, final: boolean) => void, onFail: (reason: string) => void): Promise<'ok' | 'denied' | 'no-offline'> {
  const m = native();
  if (!m || !m.supportsOnDeviceRecognition()) return 'no-offline';
  stop();
  const perm = await m.requestPermissionsAsync();
  if (!perm.granted) return 'denied';
  want = true;
  let restarts: number[] = [];
  const begin = () => m.start({ lang, interimResults: true, continuous: true, requiresOnDeviceRecognition: true });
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
      // No offline model for this language yet: ask Android to download it, and report.
      if (e.error === 'language-not-supported') m.androidTriggerOfflineModelDownload({ locale: lang }).catch(() => {});
      if (FATAL.includes(e.error)) { stop(); onFail(e.error); }
    }),
  ];
  begin();
  return 'ok';
}

export function stop() {
  want = false;
  subs.forEach(s => s.remove());
  subs = [];
  try { native()?.abort(); } catch { /* nothing was running */ }
}
