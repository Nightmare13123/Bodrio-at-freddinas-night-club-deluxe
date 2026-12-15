import type { AssetSlotType, CharacterId, CustomAssetOverrides, SaveData } from '../types/game';

const DB_NAME = 'fnas2_meme_assets_db';
const DB_VERSION = 1;
const STORE_NAME = 'assets';
const SAVE_STORAGE_KEY = 'fnas2_save_v1';

interface StoredAssetRecord {
  key: string;
  fileName: string;
  blob: Blob;
  updatedAt: number;
}

export const DEFAULT_SAVE_DATA: SaveData = {
  unlockedNight: 1,
  completedNights: [],
  customNightClears: [],
  reducedVhs: false,
  fastClock: false,
  masterVolume: 0.75,
};

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE_DATA };
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      unlockedNight: Math.min(5, Math.max(1, Number(parsed.unlockedNight) || 1)),
      completedNights: Array.isArray(parsed.completedNights) ? parsed.completedNights : [],
      customNightClears: Array.isArray(parsed.customNightClears) ? parsed.customNightClears : [],
      reducedVhs: Boolean(parsed.reducedVhs),
      fastClock: Boolean(parsed.fastClock),
      masterVolume:
        typeof parsed.masterVolume === 'number'
          ? Math.min(1, Math.max(0, parsed.masterVolume))
          : 0.75,
    };
  } catch {
    return { ...DEFAULT_SAVE_DATA };
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in restricted frames
  }
}

function openAssetDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

export function makeAssetKey(target: CharacterId | 'mask', slot: AssetSlotType): string {
  return `${target}:${slot}`;
}

export function createEmptyOverrides(): CustomAssetOverrides {
  return {
    tung: {},
    homero: {},
    dud: {},
    donas: {},
    bart: {},
  };
}

export async function loadAllCustomAssets(): Promise<CustomAssetOverrides> {
  const result = createEmptyOverrides();
  try {
    const db = await openAssetDb();
    const records = await new Promise<StoredAssetRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as StoredAssetRecord[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();

    for (const rec of records) {
      const [target, slot] = rec.key.split(':') as [CharacterId | 'mask', AssetSlotType];
      const url = URL.createObjectURL(rec.blob);
      if (target === 'mask' && slot === 'image') {
        result.maskImageUrl = url;
        result.maskImageName = rec.fileName;
      } else if (target !== 'mask' && result[target]) {
        if (slot === 'image') {
          result[target].imageUrl = url;
          result[target].imageName = rec.fileName;
        } else if (slot === 'proximityAudio') {
          result[target].proximityAudioUrl = url;
          result[target].proximityAudioName = rec.fileName;
        } else if (slot === 'jumpscareAudio') {
          result[target].jumpscareAudioUrl = url;
          result[target].jumpscareAudioName = rec.fileName;
        }
      }
    }
  } catch {
    // Graceful fallback if IndexedDB is blocked
  }
  return result;
}

export async function saveCustomAsset(
  target: CharacterId | 'mask',
  slot: AssetSlotType,
  file: File
): Promise<string> {
  const key = makeAssetKey(target, slot);
  const url = URL.createObjectURL(file);
  try {
    const db = await openAssetDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const record: StoredAssetRecord = {
        key,
        fileName: file.name,
        blob: file,
        updatedAt: Date.now(),
      };
      const req = store.put(record);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // Still return session ObjectURL even if persistence fails
  }
  return url;
}

export async function deleteCustomAsset(
  target: CharacterId | 'mask',
  slot: AssetSlotType
): Promise<void> {
  const key = makeAssetKey(target, slot);
  try {
    const db = await openAssetDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // Ignore
  }
}

export async function clearAllCustomAssets(): Promise<void> {
  try {
    const db = await openAssetDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // Ignore
  }
}

export function revokeOverrideUrls(overrides: CustomAssetOverrides): void {
  if (overrides.maskImageUrl) URL.revokeObjectURL(overrides.maskImageUrl);
  (['tung', 'homero', 'dud', 'donas', 'bart'] as CharacterId[]).forEach((id) => {
    const item = overrides[id];
    if (!item) return;
    if (item.imageUrl) URL.revokeObjectURL(item.imageUrl);
    if (item.proximityAudioUrl) URL.revokeObjectURL(item.proximityAudioUrl);
    if (item.jumpscareAudioUrl) URL.revokeObjectURL(item.jumpscareAudioUrl);
  });
}
