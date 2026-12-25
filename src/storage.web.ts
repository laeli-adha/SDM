import { database } from "./database";
import { attachUserRelation, createInitialData, toUserScopedData } from "./dataFactory";
import type { AppData } from "./types";

const STORAGE_KEY = "saku-finance-notes-v1";
const LEGACY_DATABASE = "keyval-store";
const LEGACY_STORE = "keyval";

async function readLegacyWebData(): Promise<AppData | undefined> {
  return new Promise((resolve, reject) => {
    const openRequest = indexedDB.open(LEGACY_DATABASE);
    openRequest.onupgradeneeded = () => {
      const legacyDb = openRequest.result;
      if (!legacyDb.objectStoreNames.contains(LEGACY_STORE)) {
        legacyDb.createObjectStore(LEGACY_STORE);
      }
    };
    openRequest.onerror = () => reject(openRequest.error ?? new Error("Legacy IndexedDB could not be opened."));
    openRequest.onsuccess = () => {
      const legacyDb = openRequest.result;
      if (!legacyDb.objectStoreNames.contains(LEGACY_STORE)) {
        legacyDb.close();
        resolve(undefined);
        return;
      }
      const readRequest = legacyDb.transaction(LEGACY_STORE, "readonly").objectStore(LEGACY_STORE).get(STORAGE_KEY);
      readRequest.onerror = () => {
        legacyDb.close();
        reject(readRequest.error ?? new Error("Legacy app data could not be read."));
      };
      readRequest.onsuccess = () => {
        legacyDb.close();
        resolve(readRequest.result as AppData | undefined);
      };
    };
  });
}

async function loadWebData(): Promise<AppData> {
  const existingUser = await database.users.toCollection().first();
  if (!existingUser) {
    const legacyData = await readLegacyWebData();
    if (legacyData?.user) {
      const defaults = createInitialData();
      const migrated = {
        ...defaults,
        ...legacyData,
        settings: { ...defaults.settings, ...legacyData.settings },
      };
      await saveWebData(migrated);
      return attachUserRelation(migrated);
    }
    return createInitialData();
  }

  const defaults = createInitialData();
  const [settings, wallets, categories, transactions, labels, notes] = await database.transaction(
    "r",
    [
      database.settings,
      database.wallets,
      database.transactionCategory,
      database.transactions,
      database.noteLabels,
      database.note,
    ],
    async () => Promise.all([
      database.settings.where("userId").equals(existingUser.id).first(),
      database.wallets.where("userId").equals(existingUser.id).toArray(),
      database.transactionCategory.where("userId").equals(existingUser.id).toArray(),
      database.transactions.where("userId").equals(existingUser.id).toArray(),
      database.noteLabels.where("userId").equals(existingUser.id).toArray(),
      database.note.where("userId").equals(existingUser.id).toArray(),
    ]),
  );

  return {
    user: existingUser,
    settings: { ...defaults.settings, ...settings, userId: existingUser.id },
    wallets,
    categories,
    transactions,
    labels,
    notes,
  };
}

async function saveWebData(data: AppData): Promise<void> {
  if (!data.user) throw new Error("A user is required before saving Saku data.");
  const scoped = toUserScopedData(data);
  const userId = data.user.id;

  await database.transaction(
    "rw",
    [
      database.users,
      database.settings,
      database.wallets,
      database.transactionCategory,
      database.transactions,
      database.noteLabels,
      database.note,
    ],
    async () => {
      await database.users.put(data.user!);
      await Promise.all([
        database.settings.where("userId").equals(userId).delete(),
        database.wallets.where("userId").equals(userId).delete(),
        database.transactionCategory.where("userId").equals(userId).delete(),
        database.transactions.where("userId").equals(userId).delete(),
        database.noteLabels.where("userId").equals(userId).delete(),
        database.note.where("userId").equals(userId).delete(),
      ]);
      await Promise.all([
        database.settings.put(scoped.settings),
        database.wallets.bulkPut(scoped.wallets),
        database.transactionCategory.bulkPut(scoped.categories),
        database.transactions.bulkPut(scoped.transactions),
        database.noteLabels.bulkPut(scoped.labels),
        database.note.bulkPut(scoped.notes),
      ]);
    },
  );
}

export async function loadData(): Promise<AppData> {
  return loadWebData();
}

export async function saveData(data: AppData): Promise<void> {
  if (!data.user) throw new Error("A user is required before saving Saku data.");
  await saveWebData(data);
}

export { createRecord, touch } from "./dataFactory";
