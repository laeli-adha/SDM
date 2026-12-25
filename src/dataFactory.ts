import type { AppData, Category, NoteLabel, Settings, Wallet } from "./types";
import type { FinanceTransaction, Note } from "./types";

export type UserScopedAppData = Omit<
  AppData,
  "settings" | "wallets" | "categories" | "transactions" | "labels" | "notes"
> & {
  settings: Settings & { userId: string };
  wallets: (Wallet & { userId: string })[];
  categories: (Category & { userId: string })[];
  transactions: (FinanceTransaction & { userId: string })[];
  labels: (NoteLabel & { userId: string })[];
  notes: (Note & { userId: string })[];
};

const now = () => new Date().toISOString();
const makeId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
const timestamped = <T extends object>(fields: T) => ({
  id: makeId(),
  createdAt: now(),
  updatedAt: now(),
  ...fields,
});

const defaultCategories: Omit<Category, "id" | "createdAt" | "updatedAt">[] = [
  { name: "Gaji", type: "income", color: "#168b70" },
  { name: "Bonus", type: "income", color: "#4e8fc5" },
  { name: "Investasi", type: "income", color: "#9a75c7" },
  { name: "Makanan", type: "expense", color: "#ee916f" },
  { name: "Transportasi", type: "expense", color: "#e7ae55" },
  { name: "Belanja", type: "expense", color: "#d77c9e" },
  { name: "Tagihan", type: "expense", color: "#7880c4" },
];

const defaultLabels: Omit<NoteLabel, "id" | "createdAt" | "updatedAt">[] = [
  { name: "Pribadi", color: "#eaa78c" },
  { name: "Ide", color: "#e5c26c" },
  { name: "Pekerjaan", color: "#8eb7a0" },
  { name: "Penting", color: "#d8868e" },
];

export const createInitialData = (): AppData => ({
  user: null,
  settings: timestamped({
    currency: "rupiah",
    theme: "light",
    preventNegativeBalance: false,
  }) as Settings,
  wallets: [timestamped({ name: "main", initialBalance: 0, isDefault: true }) as Wallet],
  categories: defaultCategories.map((category) => timestamped(category)),
  transactions: [],
  labels: defaultLabels.map((label) => timestamped(label)),
  notes: [],
});

export const touch = <T extends { updatedAt: string }>(value: T): T => ({
  ...value,
  updatedAt: now(),
});
export const createRecord = timestamped;

export function attachUserRelation(data: AppData): AppData {
  if (!data.user) return data;
  return toUserScopedData(data);
}

export function toUserScopedData(data: AppData): UserScopedAppData {
  if (!data.user) throw new Error("A user is required before saving Saku data.");
  const userId = data.user.id;
  return {
    ...data,
    settings: { ...data.settings, userId },
    wallets: data.wallets.map((record) => ({ ...record, userId })),
    categories: data.categories.map((record) => ({ ...record, userId })),
    transactions: data.transactions.map((record) => ({ ...record, userId })),
    labels: data.labels.map((record) => ({ ...record, userId })),
    notes: data.notes.map((record) => ({ ...record, userId })),
  };
}
