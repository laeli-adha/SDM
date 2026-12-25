import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import NoteEditor from "./src/NoteEditor";
import { MobileDrawer, PageKey, Sidebar } from "./src/components/Navigation";
import CategoriesPage from "./src/pages/CategoriesPage";
import PreferencesPage from "./src/pages/PreferencesPage";
import TransactionsPage from "./src/pages/TransactionsPage";
import WalletsPage from "./src/pages/WalletsPage";
import { createRecord, loadData, saveData, touch } from "./src/storage";
import type {
  AppData,
  Category,
  FinanceTransaction,
  Note,
  TransactionItem,
  TransactionType,
  Wallet,
} from "./src/types";

type TransactionDraft = {
  id?: string;
  createdAt?: string;
  description: string;
  amount: string;
  categoryId: string;
};

const COLORS = ["#f8e7a9", "#f4d9ce", "#dcebdd", "#dbe8f4", "#e7ddf2", "#f6dce2", "#ffffff"];
const currencyMarks: Record<string, string> = {
  rupiah: "Rp",
  IDR: "Rp",
  USD: "$",
  SGD: "S$",
  MYR: "RM",
  EUR: "€",
};
const money = (amount: number, currency: string) =>
  `${amount < 0 ? "−" : ""}${currencyMarks[currency] ?? currency} ${Math.abs(amount).toLocaleString("id-ID")}`;
const dateLabel = (date: string) =>
  new Date(date).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
const cleanHtml = (value: string) => value.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").trim();
const emptyItem = (): TransactionDraft => ({ description: "", amount: "", categoryId: "" });
const calculateWalletBalance = (
  wallet: Wallet,
  transactions: FinanceTransaction[],
  excludedTransactionId?: string,
) =>
  wallet.initialBalance + transactions
    .filter((transaction) => transaction.walletId === wallet.id && transaction.id !== excludedTransactionId)
    .reduce((balance, transaction) => {
      const amount = transaction.items.reduce((sum, item) => sum + item.amount, 0);
      return balance + (transaction.type === "income" ? amount : -amount);
    }, 0);

type PopupProps = {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: number;
};

function Popup({ visible, title, onClose, children, footer, width = 520 }: PopupProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.popup, { maxWidth: width }]}>
          <View style={styles.popupHeader}>
            <Text style={styles.popupTitle}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Tutup">
              <Text style={styles.closeButton}>×</Text>
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" style={styles.popupBody}>
            {children}
          </ScrollView>
          {footer ? <View style={styles.popupFooter}>{footer}</View> : null}
        </View>
      </View>
    </Modal>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  multiline,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: "default" | "numeric" | "email-address";
  multiline?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        keyboardType={keyboardType}
        multiline={multiline}
        style={[styles.input, multiline && styles.multilineInput]}
        placeholderTextColor="#a1aaa5"
      />
    </View>
  );
}

function ActionButton({
  label,
  onPress,
  secondary = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[styles.actionButton, secondary && styles.secondaryButton, disabled && { opacity: 0.5 }]}
    >
      <Text style={[styles.actionButtonText, secondary && styles.secondaryButtonText]}>{label}</Text>
    </Pressable>
  );
}

function ChoicePill({
  label,
  selected,
  onPress,
  color,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  color?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.choicePill,
        selected && styles.choicePillSelected,
        color ? { borderColor: color, backgroundColor: `${color}30` } : null,
      ]}
    >
      <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{label}</Text>
    </Pressable>
  );
}

function App() {
  const [data, setData] = useState<AppData | null>(null);
  const dataRef = useRef<AppData | null>(null);
  const [page, setPage] = useState<PageKey>("finance");
  const [menuOpen, setMenuOpen] = useState(false);
  const [popup, setPopup] = useState<
    "welcome" | "transaction" | "note" | "walletForm" | "categoryForm" | "transferForm" |
    "transferInfo" | "deleteWallet" | "deleteCategory" | "deleteNote" | "deleteTransaction" |
    "deleteTransfer" | null
  >(null);
  const [message, setMessage] = useState("");
  const [userIdInput, setUserIdInput] = useState("");
  const [selectedWalletId, setSelectedWalletId] = useState("");
  const [transactionType, setTransactionType] = useState<TransactionType>("expense");
  const [transactionItems, setTransactionItems] = useState<TransactionDraft[]>([emptyItem()]);
  const [transactionDate, setTransactionDate] = useState(new Date().toISOString().slice(0, 10));
  const [editingTransactionId, setEditingTransactionId] = useState<string | null>(null);
  const [activeTransferId, setActiveTransferId] = useState<string | null>(null);
  const [transferFromWalletId, setTransferFromWalletId] = useState("");
  const [transferToWalletId, setTransferToWalletId] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferDate, setTransferDate] = useState(new Date().toISOString().slice(0, 10));
  const [walletName, setWalletName] = useState("");
  const [walletBalance, setWalletBalance] = useState("");
  const [editingWalletId, setEditingWalletId] = useState<string | null>(null);
  const [deleteWalletId, setDeleteWalletId] = useState<string | null>(null);
  const [deleteWalletConfirmation, setDeleteWalletConfirmation] = useState("");
  const [deleteCategoryId, setDeleteCategoryId] = useState<string | null>(null);
  const [deleteCategoryConfirmation, setDeleteCategoryConfirmation] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [categoryType, setCategoryType] = useState<TransactionType>("expense");
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [noteColor, setNoteColor] = useState(COLORS[6]);
  const [noteLabelIds, setNoteLabelIds] = useState<string[]>([]);
  const [newLabelName, setNewLabelName] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [deleteNoteId, setDeleteNoteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const { width } = useWindowDimensions();
  const desktopNavigation = Platform.OS === "web" && width >= 860;

  useEffect(() => {
    loadData()
      .then((loaded) => {
        dataRef.current = loaded;
        setData(loaded);
        if (!loaded.user) {
          setUserIdInput(`user-${Math.random().toString(36).slice(2, 8)}`);
          setPopup("welcome");
        }
      })
      .catch((error: unknown) => {
        setLoadError(error instanceof Error ? error.message : "Penyimpanan tidak dapat dibuka.");
      })
      .finally(() => setLoading(false));
  }, []);

  const persist = async (next: AppData) => {
    dataRef.current = next;
    setData(next);
    try {
      await saveData(next);
    } catch (error) {
      setMessage(`Gagal menyimpan data: ${error instanceof Error ? error.message : "coba lagi."}`);
    }
  };
  const update = (transform: (current: AppData) => AppData) => {
    const current = dataRef.current;
    if (current) void persist(transform(current));
  };
  const notify = (text: string) => {
    setMessage(text);
    setTimeout(() => setMessage(""), 3000);
  };

  const theme = data?.settings.theme ?? "light";
  const dark = theme === "dark";
  const palette = dark
    ? { background: "#141a17", surface: "#1d2621", text: "#f1f5f2", muted: "#aab6ae", border: "#35423a", green: "#92d5b2" }
    : { background: "#f6f8f5", surface: "#ffffff", text: "#25332b", muted: "#7d8982", border: "#e8ece8", green: "#267457" };
  const activeWallet = data?.wallets.find((wallet) => wallet.id === selectedWalletId) ??
    data?.wallets.find((wallet) => wallet.isDefault) ??
    data?.wallets[0];
  const visibleTransactions = useMemo(
    () => data?.transactions.filter((transaction) => transaction.walletId === activeWallet?.id) ?? [],
    [data?.transactions, activeWallet?.id],
  );
  const allTransactions = useMemo(
    () => [...(data?.transactions ?? [])].sort((left, right) =>
      right.date.localeCompare(left.date) || right.createdAt.localeCompare(left.createdAt),
    ),
    [data?.transactions],
  );
  const totalBalanceValue = data
    ? data.wallets.reduce((total, wallet) => total + calculateWalletBalance(wallet, data.transactions), 0)
    : 0;
  const walletBalanceValue = activeWallet && data
    ? calculateWalletBalance(activeWallet, data.transactions)
    : 0;
  const totalIncome = visibleTransactions
    .filter((transaction) => transaction.type === "income")
    .reduce((sum, transaction) => sum + transaction.items.reduce((s, item) => s + item.amount, 0), 0);
  const totalExpense = visibleTransactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((sum, transaction) => sum + transaction.items.reduce((s, item) => s + item.amount, 0), 0);
  const activeTransferTransactions = data?.transactions.filter(
    (transaction) => transaction.transferId === activeTransferId,
  ) ?? [];

  const resetTransactionForm = () => {
    setEditingTransactionId(null);
    setTransactionType("expense");
    setTransactionItems([emptyItem()]);
    setTransactionDate(new Date().toISOString().slice(0, 10));
  };
  const openNewTransaction = () => {
    resetTransactionForm();
    setPopup("transaction");
  };
  const openEditTransaction = (transaction: FinanceTransaction) => {
    if (transaction.transferId) {
      setActiveTransferId(transaction.transferId);
      setPopup("transferInfo");
      return;
    }
    setEditingTransactionId(transaction.id);
    setTransactionType(transaction.type);
    setTransactionDate(transaction.date.slice(0, 10));
    setSelectedWalletId(transaction.walletId);
    setTransactionItems(transaction.items.map((item) => ({
      id: item.id,
      createdAt: item.createdAt,
      description: item.description,
      amount: String(item.amount),
      categoryId: item.categoryId,
    })));
    setPopup("transaction");
  };
  const saveTransaction = () => {
    const current = dataRef.current;
    const targetWallet = current?.wallets.find((wallet) => wallet.id === activeWallet?.id);
    if (!current || !targetWallet) return;
    if (transactionItems.some((item) => !item.description.trim() || !Number(item.amount) || Number(item.amount) <= 0 || !item.categoryId)) {
      notify("Lengkapi keterangan, jumlah, dan kategori setiap item.");
      return;
    }
    if (current.settings.preventNegativeBalance) {
      const existing = current.transactions.find((transaction) => transaction.id === editingTransactionId);
      const proposedAmount = transactionItems.reduce((sum, item) => sum + Number(item.amount), 0);
      const proposedChange = transactionType === "income" ? proposedAmount : -proposedAmount;
      const affectedWalletIds = new Set([targetWallet.id, ...(existing ? [existing.walletId] : [])]);
      for (const walletId of affectedWalletIds) {
        const wallet = current.wallets.find((entry) => entry.id === walletId);
        if (!wallet) continue;
        const previousBalance = calculateWalletBalance(wallet, current.transactions);
        const balanceWithoutEditedTransaction = calculateWalletBalance(
          wallet,
          current.transactions,
          existing?.id,
        );
        const resultingBalance =
          balanceWithoutEditedTransaction + (wallet.id === targetWallet.id ? proposedChange : 0);
        if (resultingBalance < 0 && resultingBalance < previousBalance) {
          notify(`Transaksi ditolak: saldo akhir wallet "${wallet.name}" akan menjadi minus.`);
          return;
        }
      }
    }
    const timestamp = new Date().toISOString();
    const items: TransactionItem[] = transactionItems.map((item) => {
      return {
        id: item.id ?? createRecord({}).id,
        createdAt: item.createdAt ?? timestamp,
        updatedAt: timestamp,
        description: item.description.trim(),
        amount: Number(item.amount),
        categoryId: item.categoryId,
      };
    });
    if (editingTransactionId) {
      update((current) => ({
        ...current,
        transactions: current.transactions.map((transaction) =>
          transaction.id === editingTransactionId
            ? touch({ ...transaction, walletId: targetWallet.id, type: transactionType, date: transactionDate, items })
            : transaction,
        ),
      }));
    } else {
      const transaction = createRecord({
        walletId: targetWallet.id,
        type: transactionType,
        date: transactionDate,
        items,
      });
      update((current) => ({ ...current, transactions: [transaction, ...current.transactions] }));
    }
    setPopup(null);
    notify(editingTransactionId ? "Transaksi diperbarui." : "Transaksi berhasil disimpan.");
  };

  const openNewNote = () => {
    setEditingNoteId(null);
    setNoteTitle("");
    setNoteContent("");
    setNoteColor(COLORS[6]);
    setNoteLabelIds([]);
    setNewLabelName("");
    setPopup("note");
  };
  const openEditNote = (note: Note) => {
    setEditingNoteId(note.id);
    setNoteTitle(note.title);
    setNoteContent(note.content);
    setNoteColor(note.color);
    setNoteLabelIds(note.labelIds);
    setNewLabelName("");
    setPopup("note");
  };
  const createLabel = () => {
    if (!newLabelName.trim() || !data) return;
    const duplicate = data.labels.find((label) => label.name.toLowerCase() === newLabelName.trim().toLowerCase());
    if (duplicate) {
      setNoteLabelIds((ids) => [...new Set([...ids, duplicate.id])]);
      setNewLabelName("");
      return;
    }
    const label = createRecord({ name: newLabelName.trim(), color: "#8eb7a0" });
    update((current) => ({ ...current, labels: [...current.labels, label] }));
    setNoteLabelIds((ids) => [...ids, label.id]);
    setNewLabelName("");
  };
  const saveNote = () => {
    if (!data) return;
    if (!noteTitle.trim() && !cleanHtml(noteContent)) {
      notify("Tambahkan judul atau isi catatan terlebih dahulu.");
      return;
    }
    if (editingNoteId) {
      update((current) => ({
        ...current,
        notes: current.notes.map((note) =>
          note.id === editingNoteId
            ? touch({ ...note, title: noteTitle.trim(), content: noteContent, color: noteColor, labelIds: noteLabelIds })
            : note,
        ),
      }));
    } else {
      const note = createRecord({
        title: noteTitle.trim(),
        content: noteContent,
        color: noteColor,
        labelIds: noteLabelIds,
      });
      update((current) => ({ ...current, notes: [note, ...current.notes] }));
    }
    setPopup(null);
    notify(editingNoteId ? "Catatan diperbarui." : "Catatan tersimpan.");
  };

  const openNewWallet = () => {
    setEditingWalletId(null);
    setWalletName("");
    setWalletBalance("");
    setPopup("walletForm");
  };
  const openEditWallet = (wallet: Wallet) => {
    setEditingWalletId(wallet.id);
    setWalletName(wallet.name);
    setWalletBalance(String(wallet.initialBalance));
    setPopup("walletForm");
  };
  const openTransferForm = () => {
    const current = dataRef.current;
    if (!current || current.wallets.length < 2) {
      notify("Tambahkan wallet lain sebelum membuat transfer.");
      return;
    }
    const sender = current.wallets.find((wallet) => wallet.id === activeWallet?.id) ?? current.wallets[0];
    const receiver = current.wallets.find((wallet) => wallet.id !== sender.id);
    if (!receiver) return;
    setTransferFromWalletId(sender.id);
    setTransferToWalletId(receiver.id);
    setTransferAmount("");
    setTransferDate(new Date().toISOString().slice(0, 10));
    setPopup("transferForm");
  };
  const openNewCategory = () => {
    setEditingCategoryId(null);
    setCategoryName("");
    setCategoryType("expense");
    setPopup("categoryForm");
  };
  const openEditCategory = (category: Category) => {
    setEditingCategoryId(category.id);
    setCategoryName(category.name);
    setCategoryType(category.type);
    setPopup("categoryForm");
  };

  const submitWallet = () => {
    if (!data || !walletName.trim() || Number(walletBalance) < 0 || !Number.isFinite(Number(walletBalance || "0"))) {
      notify("Nama wallet dan saldo awal yang valid diperlukan.");
      return;
    }
    if (editingWalletId) {
      update((current) => ({
        ...current,
        wallets: current.wallets.map((wallet) =>
          wallet.id === editingWalletId
            ? touch({ ...wallet, name: walletName.trim(), initialBalance: Number(walletBalance || 0) })
            : wallet,
        ),
      }));
    } else {
      const wallet = createRecord({
        name: walletName.trim(),
        initialBalance: Number(walletBalance || 0),
        isDefault: data.wallets.length === 0,
      });
      update((current) => ({ ...current, wallets: [...current.wallets, wallet] }));
    }
    setWalletName("");
    setWalletBalance("");
    setEditingWalletId(null);
    setPopup(null);
    notify("Wallet berhasil disimpan.");
  };
  const saveTransfer = () => {
    const current = dataRef.current;
    const amount = Number(transferAmount);
    const sender = current?.wallets.find((wallet) => wallet.id === transferFromWalletId);
    const receiver = current?.wallets.find((wallet) => wallet.id === transferToWalletId);
    if (!current || !sender || !receiver || sender.id === receiver.id || !Number.isFinite(amount) || amount <= 0 || !transferDate) {
      notify("Pilih dua wallet berbeda, tanggal, dan jumlah transfer yang valid.");
      return;
    }
    if (current.settings.preventNegativeBalance) {
      const resultingBalance = calculateWalletBalance(sender, current.transactions) - amount;
      if (resultingBalance < 0) {
        notify(`Transfer ditolak: saldo akhir wallet "${sender.name}" akan menjadi minus.`);
        return;
      }
    }

    const expenseCategory =
      current.categories.find((category) => category.type === "expense" && category.name === "Transfer keluar") ??
      createRecord({ name: "Transfer keluar", type: "expense" as const, color: "#e7ae55" });
    const incomeCategory =
      current.categories.find((category) => category.type === "income" && category.name === "Transfer masuk") ??
      createRecord({ name: "Transfer masuk", type: "income" as const, color: "#4e8fc5" });
    const transferId = createRecord({}).id;
    const expense = createRecord({
      walletId: sender.id,
      type: "expense" as const,
      date: transferDate,
      transferId,
      items: [createRecord({
        description: `Transfer dari ${sender.name} ke ${receiver.name}`,
        amount,
        categoryId: expenseCategory.id,
      })],
    });
    const income = createRecord({
      walletId: receiver.id,
      type: "income" as const,
      date: transferDate,
      transferId,
      items: [createRecord({
        description: `Terima dari ${sender.name}`,
        amount,
        categoryId: incomeCategory.id,
      })],
    });
    const addedCategories = [
      ...(current.categories.some((category) => category.id === expenseCategory.id) ? [] : [expenseCategory]),
      ...(current.categories.some((category) => category.id === incomeCategory.id) ? [] : [incomeCategory]),
    ];
    update((latest) => ({
      ...latest,
      categories: [...latest.categories, ...addedCategories],
      transactions: [expense, income, ...latest.transactions],
    }));
    setPopup(null);
    notify(`Transfer ${money(amount, current.settings.currency)} berhasil dicatat di kedua wallet.`);
  };
  const removeWallet = () => {
    if (!data || !deleteWalletId) return;
    const wallet = data.wallets.find((entry) => entry.id === deleteWalletId);
    if (!wallet || wallet.name !== deleteWalletConfirmation) return;
    if (data.wallets.length === 1) {
      notify("Minimal harus ada satu wallet.");
      return;
    }
    const removedTransferIds = new Set(
      data.transactions
        .filter((transaction) => transaction.walletId === deleteWalletId && transaction.transferId)
        .map((transaction) => transaction.transferId),
    );
    const remaining = data.wallets.filter((entry) => entry.id !== deleteWalletId);
    const defaultId = wallet.isDefault ? remaining[0].id : null;
    update((current) => ({
      ...current,
      wallets: remaining.map((entry) => ({
        ...entry,
        isDefault: defaultId ? entry.id === defaultId : entry.isDefault,
        updatedAt: defaultId && entry.id === defaultId ? new Date().toISOString() : entry.updatedAt,
      })),
      transactions: current.transactions.filter(
        (transaction) =>
          transaction.walletId !== deleteWalletId &&
          (!transaction.transferId || !removedTransferIds.has(transaction.transferId)),
      ),
    }));
    setSelectedWalletId((selected) => selected === deleteWalletId ? remaining[0].id : selected);
    setDeleteWalletId(null);
    setDeleteWalletConfirmation("");
    setPage("wallets");
    setPopup(null);
    notify(`Wallet "${wallet.name}" dan seluruh transaksinya dihapus.`);
  };
  const saveCategory = () => {
    if (!data || !categoryName.trim()) {
      notify("Nama kategori wajib diisi.");
      return;
    }
    const existingCategory = data.categories.find((category) => category.id === editingCategoryId);
    if (
      existingCategory &&
      existingCategory.type !== categoryType &&
      data.transactions.some((transaction) => transaction.items.some((item) => item.categoryId === existingCategory.id))
    ) {
      notify("Tipe kategori tidak dapat diubah karena sudah digunakan transaksi.");
      return;
    }
    if (editingCategoryId) {
      update((current) => ({
        ...current,
        categories: current.categories.map((category) =>
          category.id === editingCategoryId
            ? touch({ ...category, name: categoryName.trim(), type: categoryType })
            : category,
        ),
      }));
    } else {
      const category = createRecord({
        name: categoryName.trim(),
        type: categoryType,
        color: categoryType === "income" ? "#168b70" : "#ee916f",
      });
      update((current) => ({ ...current, categories: [...current.categories, category] }));
    }
    setCategoryName("");
    setEditingCategoryId(null);
    setPopup(null);
    notify("Kategori disimpan.");
  };
  const removeCategory = () => {
    if (!data || !deleteCategoryId) return;
    const category = data.categories.find((entry) => entry.id === deleteCategoryId);
    if (!category || category.name !== deleteCategoryConfirmation) return;
    const relatedIds = new Set(
      data.transactions
        .filter((transaction) => transaction.items.some((item) => item.categoryId === category.id))
        .map((transaction) => transaction.id),
    );
    const relatedTransferIds = new Set(
      data.transactions
        .filter((transaction) => relatedIds.has(transaction.id) && transaction.transferId)
        .map((transaction) => transaction.transferId),
    );
    const affectedIds = new Set(
      data.transactions
        .filter((transaction) => relatedIds.has(transaction.id) || (transaction.transferId && relatedTransferIds.has(transaction.transferId)))
        .map((transaction) => transaction.id),
    );
    update((current) => ({
      ...current,
      categories: current.categories.filter((entry) => entry.id !== category.id),
      transactions: current.transactions.filter((transaction) => !affectedIds.has(transaction.id)),
    }));
    setDeleteCategoryId(null);
    setDeleteCategoryConfirmation("");
    setPopup(null);
    notify(`Kategori "${category.name}" dan ${affectedIds.size} transaksi terkait dihapus.`);
  };
  const removeNote = () => {
    if (!deleteNoteId) return;
    update((current) => ({ ...current, notes: current.notes.filter((note) => note.id !== deleteNoteId) }));
    setDeleteNoteId(null);
    setPopup(null);
    notify("Catatan dihapus.");
  };
  const removeTransaction = () => {
    if (!editingTransactionId) return;
    update((current) => ({
      ...current,
      transactions: current.transactions.filter((transaction) => transaction.id !== editingTransactionId),
    }));
    setEditingTransactionId(null);
    setPopup(null);
    notify("Transaksi dihapus.");
  };
  const removeTransfer = () => {
    if (!activeTransferId) return;
    update((current) => ({
      ...current,
      transactions: current.transactions.filter((transaction) => transaction.transferId !== activeTransferId),
    }));
    setActiveTransferId(null);
    setPopup(null);
    notify("Transfer dan kedua transaksi pasangannya dihapus.");
  };
  const setDefaultWallet = (walletId: string) => {
    update((current) => ({
      ...current,
      wallets: current.wallets.map((wallet) =>
        wallet.isDefault === (wallet.id === walletId)
          ? wallet
          : touch({ ...wallet, isDefault: wallet.id === walletId }),
      ),
    }));
    setSelectedWalletId(walletId);
    notify("Wallet utama diperbarui.");
  };

  const labelFor = (id: string) => data?.labels.find((label) => label.id === id);
  const categoryFor = (id: string) => data?.categories.find((category) => category.id === id);
  const buttonFooter = (cancel: () => void, action: () => void, label = "Simpan", disabled = false) => (
    <View style={styles.footerActions}>
      <ActionButton label="Batal" secondary onPress={cancel} />
      <ActionButton label={label} onPress={action} disabled={disabled} />
    </View>
  );

  if (loading) {
    return (
      <View style={[styles.loading, { backgroundColor: palette.background }]}>
        <ActivityIndicator color="#267457" />
        <Text style={{ marginTop: 12, color: palette.muted }}>Menyiapkan ruangmu...</Text>
      </View>
    );
  }
  if (loadError) {
    return (
      <View style={styles.loading}>
        <Text style={styles.pageTitle}>Data tidak dapat dimuat</Text>
        <Text style={{ color: "#7d8982" }}>{loadError}</Text>
      </View>
    );
  }
  if (!data) return null;

  const pageHeading = {
    finance: { eyebrow: "RUANG FINANSIAL", title: "Keuanganmu" },
    transactions: { eyebrow: "RUANG FINANSIAL", title: "Transaksi" },
    notes: { eyebrow: "RUANG IDE", title: "Catatan" },
    wallets: { eyebrow: "KEUANGAN", title: "Wallet" },
    categories: { eyebrow: "KEUANGAN", title: "Kategori" },
    preferences: { eyebrow: "APLIKASI", title: "Preferensi" },
  }[page];
  const navigate = (nextPage: PageKey) => {
    setPage(nextPage);
    setMenuOpen(false);
  };

  return (
    <View style={[styles.app, desktopNavigation && styles.desktopApp, { backgroundColor: palette.background }]}>
      <StatusBar barStyle={dark ? "light-content" : "dark-content"} />
      {desktopNavigation ? <Sidebar page={page} userId={data.user?.userId ?? ""} onNavigate={navigate} /> : null}
      <View style={styles.shellContent}>
        <View style={[styles.header, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <View style={styles.headerStart}>
            {!desktopNavigation ? (
              <Pressable
                onPress={() => setMenuOpen(true)}
                accessibilityLabel="Buka menu"
                accessibilityRole="button"
                style={[styles.menuButton, { borderColor: palette.border }]}
              >
                <Text style={[styles.menuButtonText, { color: palette.text }]}>☰</Text>
              </Pressable>
            ) : null}
            {!desktopNavigation ? (
              <View style={styles.mobileBrand}>
                <View style={styles.brandMark}><Text style={styles.brandMarkText}>s</Text></View>
                <Text style={[styles.brandName, { color: palette.text }]}>saku</Text>
              </View>
            ) : null}
          </View>
          <View style={styles.headerRight}>
            {!desktopNavigation ? <Text style={[styles.userBadge, { color: palette.muted }]}>{data.user?.userId}</Text> : null}
            <Pressable
              onPress={() => navigate("preferences")}
              style={[styles.avatar, { backgroundColor: dark ? "#32463a" : "#e0eee5" }]}
              accessibilityLabel="Buka preferensi"
            >
              <Text style={{ color: palette.green, fontWeight: "800" }}>{data.user?.userId.slice(0, 1).toUpperCase()}</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.main}>
          <View style={styles.pageHeading}>
            <View>
              <Text style={[styles.eyebrow, { color: palette.green }]}>{pageHeading.eyebrow}</Text>
              <Text style={[styles.pageTitle, { color: palette.text }]}>{pageHeading.title}</Text>
            </View>
            {page === "finance" ? (
              <ActionButton label="+ Transaksi" onPress={openNewTransaction} />
            ) : page === "transactions" ? (
              <ActionButton label="+ Transaksi" onPress={openNewTransaction} />
            ) : page === "notes" ? (
              <ActionButton label="+ Catatan" onPress={openNewNote} />
            ) : null}
          </View>

        {page === "finance" ? (
          <ScrollView style={styles.pageScroll} contentContainerStyle={styles.scrollContent}>
            <View style={[styles.walletStrip, { borderColor: palette.border }]}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 9 }}>
                {data.wallets.map((wallet) => (
                  <Pressable
                    key={wallet.id}
                    onPress={() => setSelectedWalletId(wallet.id)}
                    style={[
                      styles.walletChip,
                      { backgroundColor: palette.surface, borderColor: palette.border },
                      wallet.id === activeWallet?.id && { backgroundColor: "#267457", borderColor: "#267457" },
                    ]}
                  >
                    <Text style={{ color: wallet.id === activeWallet?.id ? "white" : palette.text, fontWeight: "600" }}>
                      {wallet.name}{wallet.isDefault ? "  · utama" : ""}
                    </Text>
                  </Pressable>
                ))}
                <Pressable onPress={() => navigate("wallets")} style={[styles.addWalletChip, { borderColor: palette.border }]}>
                  <Text style={{ color: palette.green, fontWeight: "700" }}>＋ Wallet</Text>
                </Pressable>
              </ScrollView>
            </View>
            <View style={[styles.overallBalance, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              <View>
                <Text style={[styles.overallBalanceLabel, { color: palette.muted }]}>Total saldo seluruh wallet</Text>
                <Text style={[styles.overallBalanceMeta, { color: palette.muted }]}>{data.wallets.length} wallet · diperbarui otomatis</Text>
              </View>
              <Text style={[styles.overallBalanceAmount, { color: totalBalanceValue < 0 ? "#c46c5b" : palette.text }]}>
                {money(totalBalanceValue, data.settings.currency)}
              </Text>
            </View>
            <View style={[styles.balanceCard, { backgroundColor: dark ? "#1f4939" : "#1e6449" }]}>
              <View style={styles.balanceTop}>
                <Text style={styles.balanceCaption}>Saldo {activeWallet?.name ?? ""}</Text>
                <Text style={styles.balanceIcon}>◒</Text>
              </View>
              <Text style={styles.balanceAmount}>{money(walletBalanceValue, data.settings.currency)}</Text>
              <Text style={styles.balanceFootnote}>Saldo awal {money(activeWallet?.initialBalance ?? 0, data.settings.currency)}</Text>
              <View style={styles.balanceStats}>
                <View style={styles.balanceStat}>
                  <Text style={styles.statLabel}>↙ Pemasukan</Text>
                  <Text style={styles.statAmount}>{money(totalIncome, data.settings.currency)}</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.balanceStat}>
                  <Text style={styles.statLabel}>↗ Pengeluaran</Text>
                  <Text style={styles.statAmount}>{money(totalExpense, data.settings.currency)}</Text>
                </View>
              </View>
            </View>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={[styles.sectionTitle, { color: palette.text }]}>Transaksi terbaru</Text>
                <Text style={[styles.sectionSub, { color: palette.muted }]}>{visibleTransactions.length} transaksi di {activeWallet?.name}</Text>
              </View>
              <View style={styles.sectionActions}>
                <Pressable onPress={() => navigate("transactions")}><Text style={{ color: palette.green, fontWeight: "700" }}>Lihat semua →</Text></Pressable>
                <Pressable onPress={openNewTransaction}><Text style={{ color: palette.green, fontWeight: "700" }}>＋ Tambah</Text></Pressable>
              </View>
            </View>
            {visibleTransactions.length === 0 ? (
              <View style={[styles.emptyState, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                <Text style={styles.emptyIcon}>✳</Text>
                <Text style={[styles.emptyTitle, { color: palette.text }]}>Mulai catat alur uangmu</Text>
                <Text style={[styles.emptyCopy, { color: palette.muted }]}>Setiap pemasukan dan pengeluaran kecil punya cerita.</Text>
                <ActionButton label="Catat transaksi pertama" onPress={openNewTransaction} />
              </View>
            ) : (
              <View style={[styles.transactionList, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                {visibleTransactions.map((transaction, index) => {
                  const amount = transaction.items.reduce((sum, item) => sum + item.amount, 0);
                  return (
                    <Pressable
                      key={transaction.id}
                      onPress={() => openEditTransaction(transaction)}
                      style={[styles.transactionRow, index !== visibleTransactions.length - 1 && { borderBottomWidth: 1, borderColor: palette.border }]}
                    >
                      <View style={[styles.transactionIcon, { backgroundColor: transaction.type === "income" ? "#e4f3eb" : "#faece7" }]}>
                        <Text style={{ color: transaction.type === "income" ? "#267457" : "#d77f63", fontSize: 19 }}>
                          {transaction.type === "income" ? "↙" : "↗"}
                        </Text>
                      </View>
                      <View style={styles.transactionCopy}>
                        <Text style={[styles.transactionTitle, { color: palette.text }]}>{transaction.items[0]?.description}</Text>
                        <Text style={[styles.transactionMeta, { color: palette.muted }]}>
                          {transaction.items.length > 1 ? `${transaction.items.length} item · ` : ""}
                          {transaction.items.map((item) => categoryFor(item.categoryId)?.name ?? "Kategori").join(", ")} · {dateLabel(transaction.date)}
                        </Text>
                      </View>
                      <Text style={[styles.transactionAmount, { color: transaction.type === "income" ? palette.green : palette.text }]}>
                        {transaction.type === "income" ? "+" : "−"}{money(amount, data.settings.currency)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </ScrollView>
        ) : page === "notes" ? (
          <ScrollView style={styles.pageScroll} contentContainerStyle={styles.noteGrid}>
            {data.notes.length === 0 ? (
              <View style={[styles.emptyState, styles.notesEmpty, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                <Text style={styles.emptyIcon}>✎</Text>
                <Text style={[styles.emptyTitle, { color: palette.text }]}>Simpan ide sebelum lupa</Text>
                <Text style={[styles.emptyCopy, { color: palette.muted }]}>Buat catatan, tambahkan label, dan beri warna sesukamu.</Text>
                <ActionButton label="Buat catatan" onPress={openNewNote} />
              </View>
            ) : data.notes.map((note) => (
              <View key={note.id} style={[styles.noteCard, { backgroundColor: note.color, borderColor: palette.border }]}>
                <Pressable onPress={() => openEditNote(note)} style={{ flex: 1 }}>
                  <Text style={styles.noteTitle}>{note.title || "Tanpa judul"}</Text>
                  {cleanHtml(note.content) ? <Text style={styles.notePreview} numberOfLines={5}>{cleanHtml(note.content)}</Text> : null}
                  <View style={styles.noteLabels}>
                    {note.labelIds.map((id) => {
                      const label = labelFor(id);
                      return label ? <Text key={id} style={[styles.noteLabel, { backgroundColor: `${label.color}55` }]}>{label.name}</Text> : null;
                    })}
                  </View>
                </Pressable>
                <View style={styles.noteCardBottom}>
                  <Text style={styles.noteDate}>{dateLabel(note.updatedAt)}</Text>
                  <Pressable onPress={() => { setDeleteNoteId(note.id); setPopup("deleteNote"); }} hitSlop={12}>
                    <Text style={styles.noteDelete}>•••</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </ScrollView>
        ) : page === "transactions" ? (
          <TransactionsPage
            transactions={allTransactions}
            wallets={data.wallets}
            currency={data.settings.currency}
            onEdit={openEditTransaction}
            onCreate={openNewTransaction}
          />
        ) : page === "wallets" ? (
          <WalletsPage
            wallets={data.wallets}
            currency={data.settings.currency}
            onAdd={openNewWallet}
            onTransfer={openTransferForm}
            onEdit={openEditWallet}
            onDelete={(wallet) => {
              setDeleteWalletId(wallet.id);
              setDeleteWalletConfirmation("");
              setPopup("deleteWallet");
            }}
            onSetDefault={setDefaultWallet}
          />
        ) : page === "categories" ? (
          <CategoriesPage
            categories={data.categories}
            onAdd={openNewCategory}
            onEdit={openEditCategory}
            onDelete={(category) => {
              setDeleteCategoryId(category.id);
              setDeleteCategoryConfirmation("");
              setPopup("deleteCategory");
            }}
          />
        ) : (
          <PreferencesPage
            settings={data.settings}
            userId={data.user?.userId ?? ""}
            onCurrencyChange={(currency) => update((current) => ({
              ...current,
              settings: touch({ ...current.settings, currency }),
            }))}
            onThemeChange={(theme) => update((current) => ({
              ...current,
              settings: touch({ ...current.settings, theme }),
            }))}
            onGuardChange={(preventNegativeBalance) => update((current) => ({
              ...current,
              settings: touch({ ...current.settings, preventNegativeBalance }),
            }))}
          />
        )}
        </View>
      </View>

      <Popup
        visible={popup === "welcome"}
        title="Selamat datang di Saku"
        onClose={() => {}}
        footer={buttonFooter(() => {}, () => {
          if (!userIdInput.trim()) { notify("User ID tidak boleh kosong."); return; }
          const user = createRecord({ userId: userIdInput.trim() });
          update((current) => ({ ...current, user }));
          setPopup(null);
          notify("Ruang pribadimu siap digunakan.");
        }, "Mulai")}
      >
        <Text style={styles.popupHint}>Buat ID bebas untuk menandai ruang pribadimu. Data tersimpan di perangkat ini.</Text>
        <Field label="User ID" value={userIdInput} onChangeText={setUserIdInput} placeholder="contoh: naya-24" />
      </Popup>

      <Popup
        visible={popup === "walletForm"}
        title={editingWalletId ? "Ubah wallet" : "Tambah wallet"}
        onClose={() => {
          setPopup(null);
          setEditingWalletId(null);
          setWalletName("");
          setWalletBalance("");
        }}
        footer={buttonFooter(
          () => {
            setPopup(null);
            setEditingWalletId(null);
            setWalletName("");
            setWalletBalance("");
          },
          submitWallet,
          editingWalletId ? "Simpan perubahan" : "Tambah wallet",
        )}
      >
        <Field label="Nama wallet" value={walletName} onChangeText={setWalletName} placeholder="contoh: Tabungan" />
        <Field
          label={`Saldo awal (${data.settings.currency})`}
          value={walletBalance}
          onChangeText={(value) => setWalletBalance(value.replace(/[^\d.]/g, ""))}
          keyboardType="numeric"
          placeholder="0"
        />
      </Popup>

      <Popup
        visible={popup === "transferForm"}
        title="Transfer antar wallet"
        onClose={() => setPopup(null)}
        footer={buttonFooter(() => setPopup(null), saveTransfer, "Catat transfer")}
      >
        <Text style={styles.popupHint}>
          Transfer dicatat otomatis sebagai pengeluaran di wallet pengirim dan pemasukan di wallet penerima.
        </Text>
        <Text style={[styles.fieldLabel, { marginBottom: 9 }]}>Dari wallet</Text>
        <View style={styles.choiceWrap}>
          {data.wallets.map((wallet) => (
            <ChoicePill
              key={wallet.id}
              label={wallet.name}
              selected={wallet.id === transferFromWalletId}
              onPress={() => {
                setTransferFromWalletId(wallet.id);
                if (wallet.id === transferToWalletId) {
                  const nextReceiver = data.wallets.find((entry) => entry.id !== wallet.id);
                  if (nextReceiver) setTransferToWalletId(nextReceiver.id);
                }
              }}
            />
          ))}
        </View>
        <Text style={[styles.fieldLabel, { marginBottom: 9 }]}>Ke wallet</Text>
        <View style={styles.choiceWrap}>
          {data.wallets.map((wallet) => (
            <ChoicePill
              key={wallet.id}
              label={wallet.name}
              selected={wallet.id === transferToWalletId}
              onPress={() => {
                if (wallet.id === transferFromWalletId) {
                  notify("Wallet pengirim dan penerima harus berbeda.");
                  return;
                }
                setTransferToWalletId(wallet.id);
              }}
            />
          ))}
        </View>
        <Field
          label={`Jumlah (${data.settings.currency})`}
          value={transferAmount}
          onChangeText={(value) => setTransferAmount(value.replace(/[^\d.]/g, ""))}
          keyboardType="numeric"
          placeholder="0"
        />
        <Field label="Tanggal" value={transferDate} onChangeText={setTransferDate} placeholder="YYYY-MM-DD" />
      </Popup>

      <Popup
        visible={popup === "categoryForm"}
        title={editingCategoryId ? "Ubah kategori" : "Tambah kategori"}
        onClose={() => {
          setPopup(null);
          setEditingCategoryId(null);
          setCategoryName("");
        }}
        footer={buttonFooter(
          () => {
            setPopup(null);
            setEditingCategoryId(null);
            setCategoryName("");
          },
          saveCategory,
          editingCategoryId ? "Simpan perubahan" : "Tambah kategori",
        )}
      >
        <Field label="Nama kategori" value={categoryName} onChangeText={setCategoryName} placeholder="contoh: Kesehatan" />
        <Text style={[styles.fieldLabel, { marginBottom: 9 }]}>Tipe transaksi</Text>
        <View style={styles.choiceWrap}>
          {(["expense", "income"] as const).map((type) => (
            <ChoicePill
              key={type}
              label={type === "income" ? "Pemasukan" : "Pengeluaran"}
              selected={categoryType === type}
              onPress={() => setCategoryType(type)}
            />
          ))}
        </View>
      </Popup>

      <Popup
        visible={popup === "transaction"}
        title={editingTransactionId ? "Ubah transaksi" : "Transaksi baru"}
        onClose={() => setPopup(null)}
        footer={buttonFooter(() => setPopup(null), saveTransaction, "Simpan transaksi")}
      >
        <View style={styles.segmented}>
          {(["expense", "income"] as const).map((type) => (
            <Pressable key={type} onPress={() => {
              setTransactionType(type);
              setTransactionItems((items) => items.map((item) => ({ ...item, categoryId: "" })));
            }} style={[styles.segment, transactionType === type && styles.segmentActive]}>
              <Text style={[styles.segmentText, transactionType === type && styles.segmentTextActive]}>
                {type === "expense" ? "Pengeluaran" : "Pemasukan"}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Wallet</Text>
          <View style={styles.choiceWrap}>
            {data.wallets.map((wallet) => (
              <ChoicePill key={wallet.id} label={wallet.name} selected={wallet.id === activeWallet?.id} onPress={() => setSelectedWalletId(wallet.id)} />
            ))}
          </View>
        </View>
        <Field label="Tanggal" value={transactionDate} onChangeText={setTransactionDate} placeholder="YYYY-MM-DD" />
        <View style={styles.formDivider} />
        <View style={styles.itemsTitleRow}>
          <Text style={styles.fieldLabel}>Rincian item</Text>
          <Pressable onPress={() => setTransactionItems((items) => [...items, emptyItem()])}>
            <Text style={styles.textLink}>＋ Tambah item</Text>
          </Pressable>
        </View>
        {transactionItems.map((item, index) => {
          const categories = data.categories.filter((category) => category.type === transactionType);
          return (
            <View key={index} style={styles.itemForm}>
              <View style={styles.itemFormTop}>
                <Text style={styles.itemNumber}>ITEM {String(index + 1).padStart(2, "0")}</Text>
                {transactionItems.length > 1 ? (
                  <Pressable onPress={() => setTransactionItems((items) => items.filter((_, itemIndex) => itemIndex !== index))}>
                    <Text style={styles.removeItem}>Hapus</Text>
                  </Pressable>
                ) : null}
              </View>
              <Field label="Keterangan" value={item.description} onChangeText={(value) => setTransactionItems((items) => items.map((entry, i) => i === index ? { ...entry, description: value } : entry))} placeholder={transactionType === "income" ? "contoh: Gaji bulanan" : "contoh: Makan siang"} />
              <Field label={`Jumlah (${data.settings.currency})`} value={item.amount} onChangeText={(value) => setTransactionItems((items) => items.map((entry, i) => i === index ? { ...entry, amount: value.replace(/[^\d.]/g, "") } : entry))} keyboardType="numeric" placeholder="0" />
              <Text style={[styles.fieldLabel, { marginBottom: 7 }]}>Kategori {transactionType === "income" ? "pemasukan" : "pengeluaran"}</Text>
              {categories.length ? (
                <View style={styles.choiceWrap}>
                  {categories.map((category) => (
                    <ChoicePill key={category.id} label={category.name} selected={item.categoryId === category.id} color={category.color} onPress={() => setTransactionItems((items) => items.map((entry, i) => i === index ? { ...entry, categoryId: category.id } : entry))} />
                  ))}
                </View>
              ) : <Text style={styles.popupHint}>Belum ada kategori. Tambahkan melalui Kelola.</Text>}
            </View>
          );
        })}
        {editingTransactionId ? (
          <Pressable onPress={() => setPopup("deleteTransaction")} style={styles.cancelEdit}>
            <Text style={styles.dangerLink}>Hapus transaksi</Text>
          </Pressable>
        ) : null}
      </Popup>

      <Popup
        visible={popup === "note"}
        title={editingNoteId ? "Edit catatan" : "Catatan baru"}
        onClose={() => setPopup(null)}
        footer={buttonFooter(() => setPopup(null), saveNote, "Simpan catatan")}
      >
        <Field label="Judul" value={noteTitle} onChangeText={setNoteTitle} placeholder="Judul yang mudah diingat" />
        <Text style={[styles.fieldLabel, { marginBottom: 9 }]}>Warna latar</Text>
        <View style={styles.colorRow}>
          {COLORS.map((color) => (
            <Pressable key={color} onPress={() => setNoteColor(color)} style={[styles.colorDot, { backgroundColor: color }, noteColor === color && styles.colorDotSelected]} />
          ))}
        </View>
        <Text style={[styles.fieldLabel, { marginBottom: 8, marginTop: 20 }]}>Isi catatan</Text>
        <NoteEditor value={noteContent} onChange={setNoteContent} placeholder="Tulis sesuatu untuk nanti..." />
        <View style={styles.formDivider} />
        <Text style={[styles.fieldLabel, { marginBottom: 9 }]}>Label</Text>
        <View style={styles.choiceWrap}>
          {data.labels.map((label) => (
            <ChoicePill
              key={label.id}
              label={label.name}
              color={label.color}
              selected={noteLabelIds.includes(label.id)}
              onPress={() => setNoteLabelIds((ids) => ids.includes(label.id) ? ids.filter((id) => id !== label.id) : [...ids, label.id])}
            />
          ))}
        </View>
        <View style={styles.newLabelRow}>
          <TextInput value={newLabelName} onChangeText={setNewLabelName} placeholder="Buat label baru" style={[styles.input, styles.newLabelInput]} placeholderTextColor="#a1aaa5" />
          <Pressable onPress={createLabel} style={styles.addLabelButton}><Text style={styles.addLabelText}>＋ Label</Text></Pressable>
        </View>
      </Popup>

      <Popup
        visible={popup === "deleteWallet"}
        title="Hapus wallet?"
        onClose={() => { setPopup(null); setDeleteWalletId(null); }}
        footer={buttonFooter(() => { setPopup(null); setDeleteWalletId(null); }, removeWallet, "Hapus permanen", data.wallets.find((wallet) => wallet.id === deleteWalletId)?.name !== deleteWalletConfirmation)}
      >
        <Text style={styles.popupHint}>
          Semua transaksi pada wallet ini juga akan dihapus dan tidak bisa dipulihkan. Ketik nama wallet untuk melanjutkan.
        </Text>
        <Text style={styles.confirmName}>{data.wallets.find((wallet) => wallet.id === deleteWalletId)?.name}</Text>
        <Field label="Nama wallet" value={deleteWalletConfirmation} onChangeText={setDeleteWalletConfirmation} placeholder="Ketik persis nama wallet" />
      </Popup>

      <Popup
        visible={popup === "deleteCategory"}
        title="Hapus kategori?"
        onClose={() => {
          setPopup(null);
          setDeleteCategoryId(null);
          setDeleteCategoryConfirmation("");
        }}
        footer={buttonFooter(
          () => {
            setPopup(null);
            setDeleteCategoryId(null);
            setDeleteCategoryConfirmation("");
          },
          removeCategory,
          "Hapus kategori",
          data.categories.find((category) => category.id === deleteCategoryId)?.name !== deleteCategoryConfirmation,
        )}
      >
        <Text style={styles.popupHint}>
          Semua transaksi yang menggunakan kategori ini akan dihapus dan tidak bisa dipulihkan.
          Ketik nama kategori untuk melanjutkan.
        </Text>
        <Text style={styles.confirmName}>{data.categories.find((category) => category.id === deleteCategoryId)?.name}</Text>
        <Field
          label="Nama kategori"
          value={deleteCategoryConfirmation}
          onChangeText={setDeleteCategoryConfirmation}
          placeholder="Ketik persis nama kategori"
        />
      </Popup>

      <Popup
        visible={popup === "transferInfo"}
        title="Detail transfer"
        onClose={() => {
          setPopup(null);
          setActiveTransferId(null);
        }}
        footer={buttonFooter(
          () => {
            setPopup(null);
            setActiveTransferId(null);
          },
          () => setPopup("deleteTransfer"),
          "Hapus transfer",
        )}
      >
        <Text style={styles.popupHint}>Transfer terdiri dari dua transaksi yang selalu dikelola sebagai satu pasangan.</Text>
        {activeTransferTransactions.map((transaction) => {
          const wallet = data.wallets.find((entry) => entry.id === transaction.walletId);
          const amount = transaction.items.reduce((sum, item) => sum + item.amount, 0);
          return (
            <View key={transaction.id} style={styles.transferDetailRow}>
              <View style={[styles.transactionIcon, { backgroundColor: transaction.type === "income" ? "#e4f3eb" : "#faece7" }]}>
                <Text style={{ color: transaction.type === "income" ? "#267457" : "#d77f63", fontSize: 19 }}>
                  {transaction.type === "income" ? "↙" : "↗"}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.transferDetailName}>{wallet?.name ?? "Wallet"} · {transaction.type}</Text>
                <Text style={styles.transferDetailMeta}>{transaction.items[0]?.description} · {dateLabel(transaction.date)}</Text>
              </View>
              <Text style={styles.transferDetailAmount}>{money(amount, data.settings.currency)}</Text>
            </View>
          );
        })}
      </Popup>

      <Popup
        visible={popup === "deleteTransfer"}
        title="Hapus transfer?"
        onClose={() => setPopup("transferInfo")}
        footer={buttonFooter(() => setPopup("transferInfo"), removeTransfer, "Hapus kedua transaksi")}
      >
        <Text style={styles.popupHint}>Transaksi pemasukan dan pengeluaran dari transfer ini akan dihapus bersama-sama.</Text>
      </Popup>

      <Popup
        visible={popup === "deleteNote"}
        title="Hapus catatan?"
        onClose={() => { setPopup(null); setDeleteNoteId(null); }}
        footer={buttonFooter(() => { setPopup(null); setDeleteNoteId(null); }, removeNote, "Hapus")}
      >
        <Text style={styles.popupHint}>Catatan ini akan dihapus dari perangkatmu.</Text>
      </Popup>

      <Popup
        visible={popup === "deleteTransaction"}
        title="Hapus transaksi?"
        onClose={() => setPopup("transaction")}
        footer={buttonFooter(() => setPopup("transaction"), removeTransaction, "Hapus")}
      >
        <Text style={styles.popupHint}>Transaksi ini beserta seluruh itemnya akan dihapus.</Text>
      </Popup>

      {!desktopNavigation ? (
        <MobileDrawer
          visible={menuOpen}
          page={page}
          userId={data.user?.userId ?? ""}
          onNavigate={navigate}
          onClose={() => setMenuOpen(false)}
        />
      ) : null}

      {message ? (
        <View pointerEvents="none" style={styles.toastWrap}>
          <View style={styles.toast}><Text style={styles.toastText}>{message}</Text></View>
        </View>
      ) : null}
    </View>
  );
}

export default App;

const styles = StyleSheet.create({
  app: { flex: 1, minHeight: "100vh" as never },
  desktopApp: { flexDirection: "row" },
  shellContent: { flex: 1, minWidth: 0, minHeight: 0 },
  loading: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#f6f8f5" },
  header: { height: 76, borderBottomWidth: 1, paddingHorizontal: 24, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerStart: { flexDirection: "row", alignItems: "center", gap: 12 },
  mobileBrand: { flexDirection: "row", alignItems: "center", gap: 9 },
  menuButton: { width: 38, height: 38, borderWidth: 1, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  menuButtonText: { fontSize: 19, lineHeight: 22 },
  brandMark: { width: 38, height: 38, borderRadius: 13, backgroundColor: "#267457", alignItems: "center", justifyContent: "center" },
  brandMarkText: { color: "#fff", fontSize: 25, fontWeight: "800", fontStyle: "italic", lineHeight: 29 },
  brandName: { fontWeight: "800", fontSize: 20, letterSpacing: -0.7, lineHeight: 22 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 12 },
  userBadge: { fontSize: 12 },
  avatar: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  main: { flex: 1, minHeight: 0, width: "100%", maxWidth: 960, alignSelf: "center", paddingHorizontal: 24 },
  pageScroll: { flex: 1 },
  pageHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 27, paddingBottom: 19 },
  eyebrow: { fontSize: 10, fontWeight: "800", letterSpacing: 1.25, marginBottom: 5 },
  pageTitle: { fontSize: 25, fontWeight: "700", letterSpacing: -0.7, color: "#25332b" },
  actionButton: { backgroundColor: "#267457", paddingHorizontal: 16, minHeight: 41, justifyContent: "center", alignItems: "center", borderRadius: 10 },
  actionButtonText: { color: "white", fontSize: 13, fontWeight: "700" },
  secondaryButton: { backgroundColor: "#f0f3f0", borderColor: "#e4e9e4", borderWidth: 1 },
  secondaryButtonText: { color: "#58655e" },
  scrollContent: { paddingBottom: 30 },
  walletStrip: { borderBottomWidth: 1, paddingBottom: 14, marginBottom: 16 },
  walletChip: { borderWidth: 1, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 22 },
  addWalletChip: { borderWidth: 1, borderStyle: "dashed", paddingHorizontal: 13, paddingVertical: 9, borderRadius: 22 },
  balanceCard: { borderRadius: 19, padding: 22, marginBottom: 28, overflow: "hidden" },
  balanceTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  balanceCaption: { color: "#d3e7dc", fontSize: 13, fontWeight: "500" },
  balanceIcon: { color: "#b6d9c7", fontSize: 21 },
  balanceAmount: { color: "white", fontSize: 31, fontWeight: "700", letterSpacing: -0.7, marginTop: 10 },
  balanceFootnote: { color: "#c0d9cb", fontSize: 11, marginTop: 5 },
  overallBalance: { minHeight: 70, borderWidth: 1, borderRadius: 14, paddingHorizontal: 17, paddingVertical: 13, marginBottom: 14, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  overallBalanceLabel: { fontSize: 12, fontWeight: "700" },
  overallBalanceMeta: { fontSize: 10, marginTop: 4 },
  overallBalanceAmount: { fontSize: 17, fontWeight: "700", textAlign: "right" },
  balanceStats: { flexDirection: "row", gap: 22, marginTop: 22, paddingTop: 17, borderTopWidth: 1, borderColor: "#ffffff30" },
  balanceStat: { gap: 5 },
  statDivider: { width: 1, backgroundColor: "#ffffff30" },
  statLabel: { color: "#c8dfd2", fontSize: 11 },
  statAmount: { color: "#fff", fontWeight: "600", fontSize: 13 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  sectionActions: { flexDirection: "row", alignItems: "center", gap: 15 },
  sectionTitle: { fontSize: 16, fontWeight: "700" },
  sectionSub: { fontSize: 11, marginTop: 3 },
  transactionList: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 15 },
  transactionRow: { minHeight: 72, flexDirection: "row", alignItems: "center", paddingVertical: 12, gap: 12 },
  transactionIcon: { width: 40, height: 40, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  transactionCopy: { flex: 1 },
  transactionTitle: { fontSize: 13, fontWeight: "600" },
  transactionMeta: { fontSize: 11, marginTop: 5 },
  transactionAmount: { fontSize: 13, fontWeight: "700" },
  emptyState: { minHeight: 200, borderWidth: 1, borderRadius: 15, borderStyle: "dashed", alignItems: "center", justifyContent: "center", padding: 24, gap: 10 },
  emptyIcon: { color: "#8eb7a0", fontSize: 26, marginBottom: 1 },
  emptyTitle: { fontSize: 15, fontWeight: "700" },
  emptyCopy: { fontSize: 12, textAlign: "center", marginBottom: 5 },
  noteGrid: { paddingBottom: 35, flexDirection: "row", flexWrap: "wrap", alignItems: "flex-start", gap: 15 },
  notesEmpty: { width: "100%" },
  noteCard: { width: Platform.OS === "web" ? "31.8%" as never : "47%" as never, minHeight: 175, borderWidth: 1, borderRadius: 14, padding: 16 },
  noteTitle: { fontWeight: "700", fontSize: 15, color: "#29352e", marginBottom: 8 },
  notePreview: { color: "#59675f", fontSize: 12, lineHeight: 18 },
  noteLabels: { flexDirection: "row", flexWrap: "wrap", gap: 5, marginTop: 11 },
  noteLabel: { paddingHorizontal: 8, paddingVertical: 4, overflow: "hidden", borderRadius: 10, fontSize: 10, color: "#39443e" },
  noteCardBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: "auto", paddingTop: 14 },
  noteDate: { fontSize: 10, color: "#758078" },
  noteDelete: { color: "#778279", fontSize: 15, letterSpacing: 1 },
  overlay: { flex: 1, backgroundColor: "#101a1588", justifyContent: "center", alignItems: "center", padding: 18 },
  popup: { width: "100%", maxHeight: "88%", backgroundColor: "white", borderRadius: 19, overflow: "hidden", elevation: 12, shadowColor: "#112019", shadowOpacity: 0.18, shadowRadius: 24, shadowOffset: { width: 0, height: 12 } },
  popupHeader: { paddingHorizontal: 22, paddingTop: 19, paddingBottom: 14, flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderBottomWidth: 1, borderColor: "#edf0ed" },
  popupTitle: { fontSize: 17, fontWeight: "700", color: "#27362d" },
  closeButton: { color: "#77837b", fontSize: 27, lineHeight: 27, fontWeight: "300" },
  popupBody: { paddingHorizontal: 22, paddingTop: 17, paddingBottom: 8 },
  popupFooter: { paddingHorizontal: 22, paddingTop: 12, paddingBottom: 18, borderTopWidth: 1, borderColor: "#edf0ed" },
  footerActions: { flexDirection: "row", justifyContent: "flex-end", gap: 9 },
  popupHint: { color: "#748078", fontSize: 12, lineHeight: 18, marginBottom: 14 },
  field: { marginBottom: 13 },
  fieldLabel: { color: "#59665f", fontSize: 11, fontWeight: "700", marginBottom: 7 },
  input: { minHeight: 43, borderWidth: 1, borderColor: "#e4e9e5", backgroundColor: "#fbfcfb", borderRadius: 9, paddingHorizontal: 12, paddingVertical: 10, color: "#29372f", fontSize: 13, outlineStyle: "none" as never },
  multilineInput: { height: 95, textAlignVertical: "top" },
  segmented: { flexDirection: "row", backgroundColor: "#f1f4f1", borderRadius: 10, padding: 4, marginBottom: 18 },
  segment: { flex: 1, paddingVertical: 9, alignItems: "center", borderRadius: 7 },
  segmentActive: { backgroundColor: "#fff", shadowColor: "#34473a", shadowOpacity: 0.08, shadowRadius: 4, elevation: 1 },
  segmentText: { color: "#77837b", fontWeight: "600", fontSize: 12 },
  segmentTextActive: { color: "#267457" },
  choiceWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  choicePill: { borderWidth: 1, borderColor: "#e0e6e1", borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: "#fff" },
  choicePillSelected: { borderColor: "#267457", backgroundColor: "#e8f3ed" },
  choiceText: { color: "#606e66", fontSize: 11, fontWeight: "600" },
  choiceTextSelected: { color: "#267457" },
  formDivider: { height: 1, backgroundColor: "#edf0ed", marginVertical: 15 },
  itemsTitleRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 10 },
  textLink: { color: "#267457", fontSize: 11, fontWeight: "700" },
  itemForm: { borderWidth: 1, borderColor: "#e9ede9", backgroundColor: "#fcfdfc", padding: 13, borderRadius: 11, marginBottom: 11 },
  itemFormTop: { flexDirection: "row", justifyContent: "space-between", marginBottom: 10 },
  itemNumber: { color: "#9aa49d", fontSize: 9, letterSpacing: 1, fontWeight: "800" },
  removeItem: { color: "#c46c5b", fontSize: 10, fontWeight: "600" },
  colorRow: { flexDirection: "row", gap: 11, alignItems: "center" },
  colorDot: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: "#e0e4e0" },
  colorDotSelected: { borderColor: "#267457", borderWidth: 3 },
  newLabelRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  newLabelInput: { flex: 1 },
  addLabelButton: { paddingHorizontal: 12, paddingVertical: 11, backgroundColor: "#e8f3ed", borderRadius: 9 },
  addLabelText: { color: "#267457", fontSize: 11, fontWeight: "700" },
  cancelEdit: { alignSelf: "flex-end", marginTop: 10, marginBottom: 5 },
  dangerLink: { color: "#c46c5b", fontSize: 11, fontWeight: "700" },
  confirmName: { color: "#2d3c33", fontSize: 16, fontWeight: "700", marginTop: 4, marginBottom: 15 },
  transferDetailRow: { minHeight: 64, flexDirection: "row", alignItems: "center", gap: 10, borderBottomWidth: 1, borderColor: "#edf0ed" },
  transferDetailName: { color: "#344139", fontSize: 12, fontWeight: "600" },
  transferDetailMeta: { color: "#87928b", fontSize: 10, marginTop: 4 },
  transferDetailAmount: { color: "#344139", fontSize: 11, fontWeight: "700" },
  toastWrap: { position: "absolute", bottom: 80, left: 0, right: 0, alignItems: "center", paddingHorizontal: 20 },
  toast: { backgroundColor: "#23352a", paddingHorizontal: 17, paddingVertical: 11, borderRadius: 11, maxWidth: 500 },
  toastText: { color: "white", fontSize: 12, fontWeight: "500", textAlign: "center" },
});
