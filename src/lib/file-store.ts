"use client";

import { useEffect, useState } from "react";

/**
 * Lokale Ablage der Originaldateien in IndexedDB – ohne Zusatzbibliothek.
 * Die Metadaten liegen im App-Store, die Dateien selbst hier. Im
 * Produktivbetrieb übernimmt Supabase Storage (privater Bucket „documents“,
 * siehe supabase/migrations/0001_init.sql) diese Rolle.
 */

const DB_NAME = "klarfall-files";
const STORE = "files";

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") return Promise.reject(new Error("IndexedDB ist nicht verfügbar."));
  if (!dbPromise) {
    dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    dbPromise.catch(() => {
      dbPromise = null;
    });
  }
  return dbPromise;
}

function run<T>(mode: IDBTransactionMode, op: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const req = op(tx.objectStore(STORE));
        tx.oncomplete = () => resolve(req.result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error ?? new Error("Speichern abgebrochen."));
      }),
  );
}

const listeners = new Set<(id: string) => void>();
const notify = (id: string) => listeners.forEach((l) => l(id));

export async function putFile(id: string, blob: Blob) {
  await run("readwrite", (s) => s.put(blob, id));
  notify(id);
}

export const getFile = (id: string) => run<Blob | undefined>("readonly", (s) => s.get(id));

export async function deleteFile(id: string) {
  await run("readwrite", (s) => s.delete(id));
  notify(id);
}

export const clearFiles = () => run("readwrite", (s) => s.clear());

/** Entfernt Dateien, zu denen es keine Metadaten mehr gibt (z. B. nach Abbruch während „Rückgängig“). */
export async function pruneFiles(keep: Set<string>) {
  const keys = await run<IDBValidKey[]>("readonly", (s) => s.getAllKeys());
  await Promise.all(keys.filter((k) => !keep.has(String(k))).map((k) => deleteFile(String(k))));
}

export type StoredFile = { status: "loading" } | { status: "missing" } | { status: "ready"; blob: Blob; url: string };

/** Lädt eine gespeicherte Datei als Object-URL (wird beim Unmount freigegeben). */
export function useStoredFile(id: string | undefined): StoredFile {
  const [file, setFile] = useState<{ id: string; value: StoredFile } | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!id) return;
    const listener = (changed: string) => changed === id && setVersion((v) => v + 1);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, [id]);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    let url: string | undefined;
    getFile(id)
      .then((blob) => {
        if (!alive) return;
        if (!blob) return setFile({ id, value: { status: "missing" } });
        url = URL.createObjectURL(blob);
        setFile({ id, value: { status: "ready", blob, url } });
      })
      .catch(() => alive && setFile({ id, value: { status: "missing" } }));
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, version]);

  if (!id) return { status: "missing" };
  return file?.id === id ? file.value : { status: "loading" };
}
