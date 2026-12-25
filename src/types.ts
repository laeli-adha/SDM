export type Timestamped = {
  id: string;
  createdAt: string;
  updatedAt: string;
};
export type UserScoped = { userId?: string };

export type TransactionType = "income" | "expense";

export type User = Timestamped & { userId: string };
export type Settings = Timestamped & UserScoped & {
  currency: string;
  theme: "light" | "dark";
  preventNegativeBalance: boolean;
};
export type Wallet = Timestamped & UserScoped & {
  name: string;
  initialBalance: number;
  isDefault: boolean;
};
export type Category = Timestamped & UserScoped & {
  name: string;
  type: TransactionType;
  color: string;
};
export type TransactionItem = Timestamped & {
  description: string;
  amount: number;
  categoryId: string;
};
export type FinanceTransaction = Timestamped & UserScoped & {
  walletId: string;
  type: TransactionType;
  date: string;
  items: TransactionItem[];
  transferId?: string;
};
export type NoteLabel = Timestamped & UserScoped & { name: string; color: string };
export type Note = Timestamped & UserScoped & {
  title: string;
  content: string;
  color: string;
  labelIds: string[];
};

export type AppData = {
  user: User | null;
  settings: Settings;
  wallets: Wallet[];
  categories: Category[];
  transactions: FinanceTransaction[];
  labels: NoteLabel[];
  notes: Note[];
};
