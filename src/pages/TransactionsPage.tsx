import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { FinanceTransaction, Wallet } from "../types";

type Props = {
  transactions: FinanceTransaction[];
  wallets: Wallet[];
  currency: string;
  onEdit: (transaction: FinanceTransaction) => void;
  onCreate: () => void;
};

const formatMoney = (amount: number, currency: string) =>
  `${currency === "rupiah" || currency === "IDR" ? "Rp" : currency} ${Math.abs(amount).toLocaleString("id-ID")}`;
const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

export default function TransactionsPage({
  transactions, wallets, currency, onEdit, onCreate,
}: Props) {
  return (
    <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
      <View style={styles.intro}>
        <View>
          <Text style={styles.introTitle}>Semua transaksi</Text>
          <Text style={styles.introCopy}>Urut dari yang terbaru. Pilih transaksi untuk mengubah atau menghapusnya.</Text>
        </View>
        <Text style={styles.count}>{transactions.length} transaksi</Text>
      </View>
      {transactions.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Belum ada transaksi</Text>
          <Text style={styles.emptyCopy}>Transaksi yang kamu tambahkan akan tampil di sini.</Text>
          <Pressable onPress={onCreate} style={styles.primaryButton}>
            <Text style={styles.primaryButtonText}>＋ Tambah transaksi</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator>
          <View style={styles.table}>
            <View style={[styles.tableRow, styles.tableHeader]}>
              <Text style={[styles.cell, styles.typeColumn, styles.headerText]}>Tipe</Text>
              <Text style={[styles.cell, styles.dateColumn, styles.headerText]}>Tanggal</Text>
              <Text style={[styles.cell, styles.descriptionColumn, styles.headerText]}>Keterangan</Text>
              <Text style={[styles.cell, styles.walletColumn, styles.headerText]}>Wallet</Text>
              <Text style={[styles.cell, styles.itemsColumn, styles.headerText]}>Jumlah item</Text>
              <Text style={[styles.cell, styles.totalColumn, styles.headerText]}>Total</Text>
            </View>
            {transactions.map((transaction) => {
              const amount = transaction.items.reduce((sum, item) => sum + item.amount, 0);
              const walletName = wallets.find((wallet) => wallet.id === transaction.walletId)?.name ?? "Wallet";
              const income = transaction.type === "income";
              return (
                <Pressable key={transaction.id} onPress={() => onEdit(transaction)} style={styles.tableRow}>
                  <View style={[styles.cell, styles.typeColumn, styles.typeCell]}>
                    <View style={[styles.icon, income ? styles.incomeIcon : styles.expenseIcon]}>
                      <Text style={[styles.iconText, income ? styles.incomeText : styles.expenseText]}>{income ? "↙" : "↗"}</Text>
                    </View>
                    <Text style={[styles.typeText, income ? styles.incomeText : styles.expenseText]}>
                      {transaction.type}
                    </Text>
                  </View>
                  <Text style={[styles.cell, styles.dateColumn, styles.dateText]}>{formatDate(transaction.date)}</Text>
                  <View style={[styles.cell, styles.descriptionColumn]}>
                    <Text style={styles.title} numberOfLines={1}>{transaction.items[0]?.description ?? "Transaksi"}</Text>
                    {transaction.items.length > 1 ? (
                      <Text style={styles.metadata} numberOfLines={1}>+{transaction.items.length - 1} item lainnya</Text>
                    ) : null}
                  </View>
                  <Text style={[styles.cell, styles.walletColumn, styles.walletText]} numberOfLines={1}>{walletName}</Text>
                  <Text style={[styles.cell, styles.itemsColumn, styles.metadata]}>{transaction.items.length}</Text>
                  <Text style={[styles.cell, styles.totalColumn, styles.amount, income ? styles.incomeText : styles.expenseText]}>
                    {income ? "+" : "−"}{formatMoney(amount, currency)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: { flex: 1 },
  content: { paddingBottom: 35, gap: 16 },
  intro: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  introTitle: { color: "#2b3930", fontWeight: "700", fontSize: 16 },
  introCopy: { color: "#7d8982", fontSize: 12, marginTop: 5, lineHeight: 18 },
  count: { color: "#7d8982", fontSize: 11 },
  table: { width: 800, backgroundColor: "#fff", borderWidth: 1, borderColor: "#e8ece8", borderRadius: 14, overflow: "hidden" },
  tableHeader: { backgroundColor: "#f6f8f6" },
  tableRow: { minHeight: 66, flexDirection: "row", alignItems: "center", borderBottomWidth: 1, borderColor: "#e8ece8" },
  cell: { paddingHorizontal: 12, paddingVertical: 9 },
  typeColumn: { width: 112 },
  dateColumn: { width: 110 },
  descriptionColumn: { width: 220 },
  walletColumn: { width: 125 },
  itemsColumn: { width: 84, textAlign: "center" },
  totalColumn: { width: 149, textAlign: "right" },
  headerText: { color: "#7d8982", fontSize: 10, fontWeight: "700" },
  typeCell: { flexDirection: "row", alignItems: "center", gap: 7 },
  icon: { width: 28, height: 28, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  incomeIcon: { backgroundColor: "#e4f3eb" },
  expenseIcon: { backgroundColor: "#faece7" },
  iconText: { fontSize: 16 },
  typeText: { fontSize: 10, fontWeight: "700" },
  incomeText: { color: "#267457" },
  expenseText: { color: "#d77f63" },
  title: { color: "#344139", fontSize: 11, fontWeight: "600" },
  metadata: { color: "#7d8982", fontSize: 10, lineHeight: 15, marginTop: 3 },
  dateText: { color: "#59665f", fontSize: 10 },
  walletText: { color: "#59665f", fontSize: 10 },
  amount: { fontSize: 11, fontWeight: "700" },
  empty: { minHeight: 220, borderWidth: 1, borderColor: "#e8ece8", borderStyle: "dashed", borderRadius: 14, backgroundColor: "#fff", alignItems: "center", justifyContent: "center", padding: 22, gap: 10 },
  emptyTitle: { color: "#344139", fontWeight: "700", fontSize: 15 },
  emptyCopy: { color: "#7d8982", fontSize: 12, textAlign: "center" },
  primaryButton: { backgroundColor: "#267457", paddingHorizontal: 16, minHeight: 41, justifyContent: "center", alignItems: "center", borderRadius: 10, marginTop: 4 },
  primaryButtonText: { color: "#fff", fontSize: 12, fontWeight: "700" },
});
