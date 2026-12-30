// Web preview twin of bookFiles.ts: pages live in AsyncStorage (localStorage).
import { storage } from './store';

export type Pages = string[][];

export const savePages = (id: string, pages: Pages) => storage.write('pages:' + id, pages);
export const loadPages = (id: string): Promise<Pages | null> => storage.read<Pages | null>('pages:' + id, null);
export const savePdf = async (_id: string, _uri: string) => {};
export const pdfUri = (_id: string): string | null => null;
export const deletePages = (id: string) => { storage.remove('align:' + id); return storage.remove('pages:' + id); };

export type Cuts = [number, number][];
export const saveAlign = (id: string, cuts: Cuts) => storage.write('align:' + id, cuts);
export const deleteAlign = (id: string) => storage.remove('align:' + id);
export const loadAlign = (id: string): Promise<Cuts | null> => storage.read<Cuts | null>('align:' + id, null);

export const saveDraft = (id: string, raw: unknown[]) => storage.write('draft:' + id, raw);
export const loadDraft = (id: string): Promise<any[] | null> => storage.read<any[] | null>('draft:' + id, null);
export const deleteDraft = (id: string) => storage.remove('draft:' + id);

// On web the picked file is a blob: URL.
export const readBytes = async (uri: string) => new Uint8Array(await (await fetch(uri)).arrayBuffer());

// Covers: the "name" kept on the Book is the picture itself as a data URI.
export const coverUri = (name?: string) => name;
export async function saveCover(_id: string, src: { base64: string } | { uri: string; ext: string }): Promise<string> {
  if ('base64' in src) return 'data:image/jpeg;base64,' + src.base64;
  const blob = await (await fetch(src.uri)).blob();
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(blob); });
}
export const deleteCover = (_name?: string) => {};
