import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { Category } from "../types";

type Props = {
  categories: Category[];
  onAdd: () => void;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
};

export default function CategoriesPage({
  categories, onAdd, onEdit, onDelete,
}: Props) {
  return (
    <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
      <View style={styles.introRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.introTitle}>Kategori transaksi</Text>
          <Text style={styles.introCopy}>Pisahkan kategori pemasukan dan pengeluaran. Daftar kategori akan menyesuaikan tipe transaksi.</Text>
        </View>
        <Pressable onPress={onAdd} style={styles.primaryButton}>
          <Text style={styles.primaryButtonText}>＋ Tambah kategori</Text>
        </Pressable>
      </View>
      <View style={styles.columns}>
        {(["income", "expense"] as const).map((group) => (
          <View key={group} style={styles.groupCard}>
            <Text style={styles.groupTitle}>{group === "income" ? "PEMASUKAN" : "PENGELUARAN"}</Text>
            {categories.filter((category) => category.type === group).map((category) => (
              <View key={category.id} style={styles.categoryRow}>
                <View style={[styles.colorDot, { backgroundColor: category.color }]} />
                <Text style={styles.categoryName}>{category.name}</Text>
                <Pressable onPress={() => onEdit(category)} hitSlop={8}><Text style={styles.editButton}>Edit</Text></Pressable>
                <Pressable onPress={() => onDelete(category)} hitSlop={8}><Text style={styles.deleteButton}>Hapus</Text></Pressable>
              </View>
            ))}
            {categories.filter((category) => category.type === group).length === 0 ? (
              <Text style={styles.emptyText}>Belum ada kategori</Text>
            ) : null}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: { flex: 1 },
  content: { paddingBottom: 35, gap: 18 },
  introRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  introTitle: { color: "#2b3930", fontWeight: "700", fontSize: 16 },
  introCopy: { color: "#7d8982", fontSize: 12, marginTop: 5, lineHeight: 18 },
  columns: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  groupCard: { flexBasis: 260, flexGrow: 1, padding: 17, backgroundColor: "#fff", borderWidth: 1, borderColor: "#e8ece8", borderRadius: 14 },
  groupTitle: { color: "#89948d", fontWeight: "800", fontSize: 9, letterSpacing: 1, marginBottom: 9 },
  categoryRow: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 9, borderBottomWidth: 1, borderColor: "#eff2ef" },
  colorDot: { width: 9, height: 9, borderRadius: 5 },
  categoryName: { color: "#344139", fontSize: 12, fontWeight: "600", flex: 1 },
  editButton: { color: "#267457", fontSize: 10, fontWeight: "700" },
  deleteButton: { color: "#c46c5b", fontSize: 10, fontWeight: "700" },
  emptyText: { color: "#89948d", fontSize: 11, paddingVertical: 9 },
  primaryButton: { backgroundColor: "#267457", paddingHorizontal: 16, minHeight: 41, justifyContent: "center", alignItems: "center", borderRadius: 10 },
  primaryButtonText: { color: "#fff", fontSize: 12, fontWeight: "700" },
});
