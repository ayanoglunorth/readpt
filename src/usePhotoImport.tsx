// Book pages from photos: scan (straightened pages), read the text of each, keep it as a book's pages.
import { router } from 'expo-router';
import { useState } from 'react';
import { loadPages, savePages } from './bookFiles';
import { canScan, discardPages, readPage, scanPages } from './ocr';
import { addBook, getBooks } from './store';

export function usePhotoImport() {
  const [busy, setBusy] = useState<{ n: number; total: number } | null>(null);
  const [msg, setMsg] = useState('');

  /** addTo: id of a book that gets the new pages at its end; without it a new book is made. Then opens the book with the new pages chosen for the test. */
  const scan = async (addTo?: string) => {
    setMsg('');
    if (!canScan()) return setMsg('Bu sürümde sayfa tarama yok: uygulamanın yeniden derlenmesi gerekiyor.');
    let imgs: string[] | null = null;
    try {
      imgs = await scanPages(24);
      if (!imgs?.length) return;
      const fresh: string[][] = [];
      for (let i = 0; i < imgs.length; i++) { setBusy({ n: i, total: imgs.length }); fresh.push(await readPage(imgs[i])); }
      const found = fresh.filter(p => p.length).length;
      if (!found) return setMsg('Sayfalarda okunabilir metin bulunamadı. Sayfayı düz tutup aydınlıkta tekrar dene.');
      const old = (addTo && (await loadPages(addTo))) || [];
      const pages = [...old, ...fresh];
      const id = addTo ?? 'ph-' + Date.now().toString(36);
      await savePages(id, pages);
      const prev = (await getBooks()).find(b => b.id === id);
      const title = prev?.title ?? 'Fotoğraf kitabı · ' + new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
      await addBook({ ...prev, id, title, pages: pages.length, at: Date.now() });
      if (found < fresh.length) setMsg(`${fresh.length - found} sayfada metin bulunamadı.`);
      const link = `/book/${id}?from=${old.length + 1}&to=${pages.length}` as const;
      if (addTo) router.replace(link); else router.push(link);
    } catch (e) {
      setMsg('Sayfa okunamadı: ' + (e instanceof Error ? e.message : String(e)));
    } finally {
      discardPages(imgs ?? []);
      setBusy(null);
    }
  };

  return { busy, msg, scan };
}
