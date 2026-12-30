// Page text of a book: one JSON file per book in the app document folder (AsyncStorage rows are too small for a book).
// The folder is left out of Android's cloud backup (plugins/backup-rules.js).
import { Directory, File, Paths } from 'expo-file-system';

const dir = () => new Directory(Paths.document, 'books');
const file = (id: string) => new File(dir(), id + '.json');

export type Pages = string[][];

export async function savePages(id: string, pages: Pages) {
  if (!dir().exists) dir().create();
  const f = file(id);
  if (f.exists) f.delete();
  f.create();
  f.write(JSON.stringify(pages));
}

/** null when the pages are not on this phone (app data restored from a cloud backup, which leaves book text out). */
export async function loadPages(id: string): Promise<Pages | null> {
  const f = file(id);
  return f.exists ? (JSON.parse(await f.text()) as Pages) : null;
}

export async function deletePages(id: string) {
  const f = file(id);
  if (f.exists) f.delete();
}

// Book cover pictures: `<id>.cover.<time>.jpg|png|...`. The name is kept on the Book (store.ts) and is new on every change.
export const coverUri = (name?: string): string | undefined => (name && new File(dir(), name).exists ? new File(dir(), name).uri : undefined);
export async function saveCover(id: string, src: { uri: string; ext: string }): Promise<string> {
  if (!dir().exists) dir().create();
  const name = `${id}.cover.${Date.now()}.${src.ext}`;
  new File(src.uri).copy(new File(dir(), name));
  return name;
}
export function deleteCover(name?: string) {
  const f = name ? new File(dir(), name) : null;
  if (f?.exists) f.delete();
}
