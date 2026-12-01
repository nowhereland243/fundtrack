/**
 * Opt-in browser-only IndexedDB persistence for local CSV imports.
 * Never transmits data over the network; gracefully no-ops when IndexedDB is unavailable.
 */

const DB_NAME = 'fundtrack_local_csv_v1';
const DB_VERSION = 1;
const STORE_NAME = 'datasets';
const DATASET_KEY = 'active_csv_dataset';

function hasIndexedDb() {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openDb() {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDb()) {
      resolve(null);
      return;
    }
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
    } catch (err) {
      reject(err);
    }
  });
}

export async function saveCsvDataset(analyticsData) {
  if (!analyticsData || !hasIndexedDb()) return false;
  try {
    const db = await openDb();
    if (!db) return false;
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(
        {
          savedAt: new Date().toISOString(),
          analyticsData,
        },
        DATASET_KEY
      );
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    });
  } catch {
    return false;
  }
}

export async function loadCsvDataset() {
  if (!hasIndexedDb()) return null;
  try {
    const db = await openDb();
    if (!db) return null;
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(DATASET_KEY);
      req.onsuccess = () => {
        db.close();
        const record = req.result;
        resolve(record && record.analyticsData ? record : null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    });
  } catch {
    return null;
  }
}

export async function clearCsvDataset() {
  if (!hasIndexedDb()) return false;
  try {
    const db = await openDb();
    if (!db) return false;
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(DATASET_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    });
  } catch {
    return false;
  }
}
