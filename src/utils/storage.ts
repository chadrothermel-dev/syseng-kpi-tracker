import { createEmptyData, createSeedData } from '../data/seedData';
import type { AppData } from '../types/kpi';

const STORAGE_KEY = 'syseng_kpi_studio_v1';

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedData();
      saveAppData(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw) as AppData;
    if (!parsed || !Array.isArray(parsed.kpis) || !Array.isArray(parsed.entries)) {
      return createSeedData();
    }
    return parsed;
  } catch {
    return createSeedData();
  }
}

export function saveAppData(data: AppData): void {
  try {
    const next: AppData = {
      ...data,
      lastUpdated: new Date().toISOString(),
    };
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
