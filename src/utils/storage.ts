import { createEmptyData, createSeedData } from '../data/seedData';
import type { AppData } from '../types/kpi';

const STORAGE_KEY = 'syseng_kpi_studio_v1';

export interface SysEngDbBridge {
  loadData: () => Promise<AppData | null>;
  saveData: (data: AppData) => Promise<void>;
  getDbPath: () => Promise<string>;
}

declare global {
  interface Window {
    sysengDb?: SysEngDbBridge;
  }
}

export function isDesktopDbAvailable(): boolean {
  return typeof window !== 'undefined' && Boolean(window.sysengDb);
}

let pendingDbSave: Promise<void> = Promise.resolve();

function normalizeAppData(parsed: AppData): AppData {
  return {
    version: typeof parsed.version === 'number' ? parsed.version : 1,
    kpis: Array.isArray(parsed.kpis) ? parsed.kpis : [],
    entries: Array.isArray(parsed.entries) ? parsed.entries : [],
    projects: Array.isArray(parsed.projects) ? parsed.projects : [],
    tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
    lastUpdated: typeof parsed.lastUpdated === 'string' ? parsed.lastUpdated : new Date().toISOString(),
  };
}

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedData();
      if (!isDesktopDbAvailable()) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      }
      return seeded;
    }
    const parsed = JSON.parse(raw) as AppData;
    if (!parsed || !Array.isArray(parsed.kpis) || !Array.isArray(parsed.entries)) {
      return createSeedData();
    }
    return normalizeAppData(parsed);
  } catch {
    return createSeedData();
  }
}

export async function loadAppDataAsync(): Promise<AppData> {
  if (window.sysengDb) {
    try {
      const dbData = await window.sysengDb.loadData();
      if (dbData && Array.isArray(dbData.kpis)) {
        return normalizeAppData(dbData);
      }
      const seeded = createSeedData();
      await window.sysengDb.saveData(seeded);
      return seeded;
    } catch (err) {
      console.error('Failed to load from SQLite DB:', err);
    }
  }
  return loadAppData();
}

export function saveAppData(data: AppData): void {
  const next: AppData = {
    ...data,
    lastUpdated: new Date().toISOString(),
  };

  if (window.sysengDb) {
    const db = window.sysengDb;
    pendingDbSave = pendingDbSave
      .then(() => db.saveData(next))
      .catch((err) => {
        console.error('Failed to save KPI data to SQLite DB:', err);
      });
    return;
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch (err) {
    console.error('Failed to save KPI data to localStorage:', err);
  }
}

export function resetToSeedData(): AppData {
  const seeded = createSeedData();
  saveAppData(seeded);
  return seeded;
}

export function clearAllEntriesAndProjects(): AppData {
  const empty = createEmptyData();
  saveAppData(empty);
  return empty;
}
