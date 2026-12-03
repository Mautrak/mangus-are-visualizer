import { createEmptyArea, parseAreFile } from '../../shared/areParser.js';
import { serializeAreFile } from '../../shared/areSerializer.js';
import { directorySnapshot, indexArea, searchCatalog } from '../../shared/areaCatalog.js';

let catalogPromise;
let dbPromise;

function catalog() {
  if (!catalogPromise) {
    catalogPromise = fetch('/world/catalog.json').then(async (response) => {
      if (!response.ok) throw new Error('Mangus alan dizini yüklenemedi.');
      const data = await response.json();
      return { ...data, names: new Set(data.entries.map(({ summary }) => summary.filename)) };
    }).catch((error) => { catalogPromise = undefined; throw error; });
  }
  return catalogPromise;
}

function database() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open('mangus-cartographica', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('areas', { keyPath: 'filename' });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }).catch((error) => { dbPromise = undefined; throw error; });
  }
  return dbPromise;
}

async function readSaved(filename) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const store = db.transaction('areas').objectStore('areas');
    const request = filename === undefined ? store.getAll() : store.get(filename);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function baseRaw(filename, signal) {
  const { names, revision } = await catalog();
  if (!names.has(filename)) return null;
  const response = await fetch('/world/' + revision + '/' + encodeURIComponent(filename), { signal });
  if (!response.ok) throw new Error(filename + ' yüklenemedi.');
  return response.text();
}

async function combinedCatalog() {
  const [base, saved] = await Promise.all([catalog(), readSaved()]);
  if (!saved.length) return base;
  const entries = new Map(base.entries.map((entry) => [entry.summary.filename, entry]));
  for (const { filename, raw } of saved) entries.set(filename, indexArea(parseAreFile(raw, filename)));
  return { areaList: base.areaList, entries: [...entries.values()] };
}

export async function list() {
  const { entries, areaList } = await combinedCatalog();
  return directorySnapshot(entries, areaList, 'Mangus');
}

export async function search(query) {
  return searchCatalog((await combinedCatalog()).entries, query);
}

export async function open(filename, _directory, signal) {
  const saved = await readSaved(filename);
  const raw = saved?.raw ?? await baseRaw(filename, signal);
  if (raw === null) throw new Error('Dosya bulunamadı.');
  return { filename, raw, parsed: parseAreFile(raw, filename) };
}

export async function save(filename, { raw, expectedRaw }) {
  if (!/^[^/\\]+\.are$/i.test(filename)) throw new Error('Geçerli bir .are dosya adı gerekli.');
  const parsed = parseAreFile(raw, filename);
  const [base, db] = await Promise.all([baseRaw(filename), database()]);
  await new Promise((resolve, reject) => {
    const tx = db.transaction('areas', 'readwrite');
    const store = tx.objectStore('areas');
    const request = store.get(filename);
    let conflict;
    request.onsuccess = () => {
      if ((request.result?.raw ?? base) !== expectedRaw) {
        conflict = new Error(expectedRaw === null ? filename + ' zaten mevcut.' : 'Dosya başka bir sekmede değişti. Düzenlemenizi indirip sayfayı yenileyin.');
        tx.abort();
      } else {
        store.put({ filename, raw });
      }
    };
    tx.oncomplete = resolve;
    tx.onabort = () => reject(conflict || tx.error || new Error('Tarayıcıya kaydedilemedi.'));
  });
  return { filename, raw, parsed };
}

export async function create(name) {
  const trimmed = name.trim();
  if (!trimmed) throw new Error('Dosya adı gerekli.');
  const filename = /\.are$/i.test(trimmed) ? trimmed : trimmed + '.are';
  return save(filename, { raw: serializeAreFile(createEmptyArea(filename)), expectedRaw: null });
}
