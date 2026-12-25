import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { Wallet } from "../types";

type Props = {
  wallets: Wallet[];
  currency: string;
  onAdd: () => void;
  onTransfer: () => void;
  onEdit: (wallet: Wallet) => void;
  onDelete: (wallet: Wallet) => void;
  onSetDefault: (id: string) => void;
};

const formatMoney = (amount: number, currency: string) =>
  `${currency === "rupiah" || currency === "IDR" ? "Rp" : currency} ${amount.toLocaleString("id-ID")}`;

export default function WalletsPage({
  wallets, currency, onAdd, onTransfer, onEdit, onDelete, onSetDefault,
}: Props) {
  return (
    <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
      <View style={styles.introRow}>
        <View style={styles.intro}>
          <Text style={styles.introTitle}>Kelola wallet</Text>
          <Text style={styles.introCopy}>Atur dompet, saldo awal, dan wallet utama untuk ringkasan keuanganmu.</Text>
        </View>
      </View>
      <View style={styles.actionRow}>
        <Pressable onPress={onTransfer} style={styles.secondaryButton}>
          <Text style={styles.secondaryButtonText}>⇄ Transfer antar wallet</Text>
        </Pressable>
        <Pressable onPress={onAdd} style={styles.primaryButton}>
          <Text style={styles.primaryButtonText}>＋ Tambah wallet</Text>
        </Pressable>
      </View>
      <View style={styles.walletGrid}>
        {wallets.map((wallet) => (
          <View key={wallet.id} style={[styles.walletCard, wallet.isDefault && styles.walletCardDefault]}>
            <View style={styles.walletCardTop}>
              <View style={styles.walletIcon}><Text style={styles.walletIconText}>◉</Text></View>
              {wallet.isDefault ? <Text style={styles.defaultBadge}>UTAMA</Text> : null}
            </View>
            <Text style={styles.walletName}>{wallet.name}</Text>
            <Text style={styles.walletBalance}>{formatMoney(wallet.initialBalance, currency)}</Text>
            <Text style={styles.walletCaption}>Saldo awal</Text>
            <View style={styles.cardActions}>
              {!wallet.isDefault ? <TextButton label="Jadikan utama" onPress={() => onSetDefault(wallet.id)} /> : null}
              <TextButton label="Edit" onPress={() => onEdit(wallet)} />
              {wallets.length > 1 ? <TextButton label="Hapus" danger onPress={() => onDelete(wallet)} /> : null}
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

function TextButton({ label, onPress, danger = false }: { label: string; onPress: () => void; danger?: boolean }) {
  return <Pressable onPress={onPress} hitSlop={8}><Text style={[styles.textButton, danger && styles.dangerButton]}>{label}</Text></Pressable>;
}

const styles = StyleSheet.create({
  scrollView: { flex: 1 },
  content: { paddingBottom: 35, gap: 18 },
  introRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  actionRow: { flexDirection: "row", justifyContent: "flex-end", flexWrap: "wrap", gap: 9 },
  intro: { marginBottom: 1 },
  introTitle: { color: "#2b3930", fontWeight: "700", fontSize: 16 },
  introCopy: { color: "#7d8982", fontSize: 12, marginTop: 5, lineHeight: 18 },
  walletGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  walletCard: { flexBasis: 260, flexGrow: 1, minHeight: 178, padding: 17, backgroundColor: "#fff", borderWidth: 1, borderColor: "#e8ece8", borderRadius: 14 },
  walletCardDefault: { borderColor: "#acd2bb", backgroundColor: "#fbfefc" },
  walletCardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 11 },
  walletIcon: { width: 33, height: 33, borderRadius: 11, backgroundColor: "#e9f3ed", alignItems: "center", justifyContent: "center" },
  walletIconText: { color: "#267457", fontSize: 17 },
  defaultBadge: { color: "#267457", backgroundColor: "#e9f3ed", borderRadius: 9, overflow: "hidden", paddingHorizontal: 8, paddingVertical: 4, fontSize: 9, fontWeight: "800", letterSpacing: 0.6 },
  walletName: { color: "#344139", fontWeight: "700", fontSize: 14 },
  walletBalance: { color: "#267457", fontWeight: "700", fontSize: 19, marginTop: 11 },
  walletCaption: { color: "#89948d", fontSize: 10, marginTop: 3 },
  cardActions: { flexDirection: "row", gap: 14, marginTop: 16, paddingTop: 11, borderTopWidth: 1, borderColor: "#eff2ef" },
  textButton: { color: "#267457", fontSize: 11, fontWeight: "700" },
  dangerButton: { color: "#c46c5b" },
  primaryButton: { backgroundColor: "#267457", paddingHorizontal: 16, minHeight: 41, justifyContent: "center", alignItems: "center", borderRadius: 10 },
  primaryButtonText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  secondaryButton: { borderWidth: 1, borderColor: "#dfe7e1", backgroundColor: "#fff", paddingHorizontal: 14, minHeight: 41, justifyContent: "center", alignItems: "center", borderRadius: 10 },
  secondaryButtonText: { color: "#267457", fontSize: 12, fontWeight: "700" },
});
