// Book page photos to paragraphs: the document scanner (finds the page edges, straightens, removes shadows) and on-device text recognition.
// The scanner's page images are deleted once read: only the text is kept.
// Both load lazily: a build without the native modules (Expo Go, an older build) simply has no scan button.
import { File } from 'expo-file-system';
import { DS } from '../engine';

type Native = { scan: typeof import('react-native-document-scanner-plugin').default; recognize: typeof import('@infinitered/react-native-mlkit-text-recognition').recognizeText };
let mod: Native | null | undefined;
const native = (): Native | null => {
  if (mod === undefined) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded lazily: throws without the native modules
    try { mod = { scan: require('react-native-document-scanner-plugin').default, recognize: require('@infinitered/react-native-mlkit-text-recognition').recognizeText }; } catch { mod = null; }
  }
  return mod;
};

export const canScan = () => !!native();

/** Opens the scanner. Returns the straightened page images, or null when the user cancelled. */
export async function scanPages(max: number): Promise<string[] | null> {
  const m = native();
  if (!m) throw new Error('scanner');
  const r = await m.scan.scanDocument({ maxNumDocuments: max, croppedImageQuality: 90 });
  return r.status === 'success' ? r.scannedImages ?? [] : null;
}

/** Removes the page images the scanner left in the app's storage. */
export function discardPages(uris: string[]) {
  for (const uri of uris) { try { const f = new File(uri); if (f.exists) f.delete(); } catch { /* not ours to delete */ } }
}

/** Paragraphs of one scanned page (empty when no text was found). */
export async function readPage(uri: string): Promise<string[]> {
  const m = native();
  if (!m) throw new Error('ocr');
  return DS.ocrParas((await m.recognize(uri)).blocks);
}
