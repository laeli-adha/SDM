import Dexie, { type Table } from "dexie";
import type {
  Category,
  FinanceTransaction,
  Note,
  NoteLabel,
  Settings,
  User,
  Wallet,
} from "./types";

type UserRow<T> = T & { userId: string };

class SakuDatabase extends Dexie {
  users!: Table<User, string>;
  note!: Table<UserRow<Note>, string>;
  transactionCategory!: Table<UserRow<Category>, string>;
  transactions!: Table<UserRow<FinanceTransaction>, string>;
  wallets!: Table<UserRow<Wallet>, string>;
  settings!: Table<UserRow<Settings>, string>;
  noteLabels!: Table<UserRow<NoteLabel>, string>;

  constructor() {
    super("saku-finance-notes");
    this.version(2).stores({
      users: "id,userId,updatedAt",
      note: "id,userId,updatedAt,*labelIds",
      transactionCategory: "id,userId,type,name",
      transactions: "id,userId,walletId,date,type,transferId",
      wallets: "id,userId,isDefault,name",
      settings: "id,userId",
      noteLabels: "id,userId,name",
    });
  }
}

export const database = new SakuDatabase();
