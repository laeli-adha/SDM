import AsyncStorage from "@react-native-async-storage/async-storage";
import { attachUserRelation, createInitialData, createRecord, touch } from "./dataFactory";
import type { AppData } from "./types";

const STORAGE_KEY = "saku-finance-notes-v1";

export async function loadData(): Promise<AppData> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return createInitialData();
  const stored = JSON.parse(raw) as AppData;
  const defaults = createInitialData();
  return attachUserRelation({
    ...defaults,
    ...stored,
    user: stored.user ?? null,
    settings: { ...defaults.settings, ...stored.settings },
  });
}

export async function saveData(data: AppData): Promise<void> {
  if (!data.user) throw new Error("A user is required before saving Saku data.");
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(attachUserRelation(data)));
}

export { createRecord, touch };
