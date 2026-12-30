// Web preview twin of bookFiles.ts: pages live in AsyncStorage (localStorage).
import { storage } from './store';

export type Pages = string[][];

export const savePages = (id: string, pages: Pages) => storage.write('pages:' + id, pages);
export const loadPages = (id: string): Promise<Pages | null> => storage.read<Pages | null>('pages:' + id, null);
export const deletePages = (id: string) => storage.remove('pages:' + id);

// Covers: the "name" kept on the Book is the picture itself as a data URI.
export const coverUri = (name?: string) => name;
export async function saveCover(_id: string, src: { uri: string; ext: string }): Promise<string> {
  const blob = await (await fetch(src.uri)).blob();
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(blob); });
}
export const deleteCover = (_name?: string) => {};
