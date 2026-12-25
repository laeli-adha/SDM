import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

export type PageKey = "finance" | "transactions" | "notes" | "wallets" | "categories" | "preferences";

type Props = {
  page: PageKey;
  userId: string;
  onNavigate: (page: PageKey) => void;
};

const pages: { key: PageKey; label: string; icon: string; section: string }[] = [
  { key: "finance", label: "Ringkasan", icon: "◈", section: "RUANG KERJA" },
  { key: "transactions", label: "Transaksi", icon: "↕", section: "RUANG KERJA" },
  { key: "notes", label: "Catatan", icon: "▤", section: "RUANG KERJA" },
  { key: "wallets", label: "Wallet", icon: "◉", section: "KEUANGAN" },
  { key: "categories", label: "Kategori", icon: "⊞", section: "KEUANGAN" },
  { key: "preferences", label: "Preferensi", icon: "⚙", section: "APLIKASI" },
];

function Brand() {
  return (
    <View style={styles.brand}>
      <View style={styles.brandMark}><Text style={styles.brandMarkText}>s</Text></View>
      <View>
        <Text style={styles.brandName}>saku</Text>
        <Text style={styles.brandSubtitle}>uang & cerita kecilmu</Text>
      </View>
    </View>
  );
}

function NavigationItems({ page, onNavigate }: Pick<Props, "page" | "onNavigate">) {
  let lastSection = "";
  return (
    <View style={styles.navigation}>
      {pages.map((item) => {
        const showSection = item.section !== lastSection;
        lastSection = item.section;
        const active = item.key === page;
        return (
          <React.Fragment key={item.key}>
            {showSection ? <Text style={styles.sectionLabel}>{item.section}</Text> : null}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => onNavigate(item.key)}
              style={[styles.navItem, active && styles.navItemActive]}
            >
              <Text style={[styles.navIcon, active && styles.navTextActive]}>{item.icon}</Text>
              <Text style={[styles.navText, active && styles.navTextActive]}>{item.label}</Text>
            </Pressable>
          </React.Fragment>
        );
      })}
    </View>
  );
}

function UserBadge({ userId }: { userId: string }) {
  return (
    <View style={styles.userCard}>
      <View style={styles.avatar}><Text style={styles.avatarText}>{userId.slice(0, 1).toUpperCase()}</Text></View>
      <View style={{ flex: 1 }}>
        <Text style={styles.userLabel}>Ruang pribadimu</Text>
        <Text style={styles.userId} numberOfLines={1}>{userId}</Text>
      </View>
    </View>
  );
}

export function Sidebar({ page, userId, onNavigate }: Props) {
  return (
    <View style={styles.sidebar}>
      <Brand />
      <NavigationItems page={page} onNavigate={onNavigate} />
      <UserBadge userId={userId} />
    </View>
  );
}

type DrawerProps = Props & {
  visible: boolean;
  onClose: () => void;
};

export function MobileDrawer({ visible, page, userId, onNavigate, onClose }: DrawerProps) {
  const navigate = (nextPage: PageKey) => {
    onNavigate(nextPage);
    onClose();
  };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalRoot}>
        <Pressable accessibilityLabel="Tutup menu" style={styles.backdrop} onPress={onClose} />
        <View style={styles.drawer}>
          <View style={styles.drawerTop}>
            <Brand />
            <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Tutup menu">
              <Text style={styles.closeButton}>×</Text>
            </Pressable>
          </View>
          <NavigationItems page={page} onNavigate={navigate} />
          <UserBadge userId={userId} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    width: 244,
    minHeight: "100%" as never,
    paddingHorizontal: 17,
    paddingTop: 25,
    paddingBottom: 16,
    backgroundColor: "#fff",
    borderRightWidth: 1,
    borderColor: "#e8ece8",
  },
  brand: { flexDirection: "row", alignItems: "center", gap: 11 },
  brandMark: { width: 38, height: 38, borderRadius: 13, backgroundColor: "#267457", alignItems: "center", justifyContent: "center" },
  brandMarkText: { color: "#fff", fontSize: 25, fontWeight: "800", fontStyle: "italic", lineHeight: 29 },
  brandName: { color: "#25332b", fontWeight: "800", fontSize: 20, letterSpacing: -0.7, lineHeight: 22 },
  brandSubtitle: { color: "#7d8982", fontSize: 11, marginTop: 2 },
  navigation: { flex: 1, paddingTop: 35 },
  sectionLabel: { color: "#9aa59e", fontSize: 9, letterSpacing: 1, fontWeight: "800", marginTop: 15, marginBottom: 8, paddingHorizontal: 10 },
  navItem: { minHeight: 43, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 11, borderRadius: 10, marginBottom: 3 },
  navItemActive: { backgroundColor: "#e9f3ed" },
  navIcon: { width: 18, textAlign: "center", color: "#8b9890", fontSize: 17 },
  navText: { color: "#617067", fontSize: 12, fontWeight: "600" },
  navTextActive: { color: "#267457", fontWeight: "700" },
  userCard: { borderTopWidth: 1, borderColor: "#edf0ed", paddingTop: 15, flexDirection: "row", alignItems: "center", gap: 10 },
  avatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: "#e0eee5", alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#267457", fontWeight: "800" },
  userLabel: { color: "#8b9690", fontSize: 10 },
  userId: { color: "#344139", fontSize: 11, fontWeight: "600", marginTop: 3 },
  modalRoot: { flex: 1, flexDirection: "row", backgroundColor: "#101a1588" },
  backdrop: { ...StyleSheet.absoluteFillObject },
  drawer: { width: 285, maxWidth: "82%", backgroundColor: "#fff", padding: 18, paddingTop: 24 },
  drawerTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  closeButton: { color: "#77837b", fontSize: 27, lineHeight: 27, fontWeight: "300" },
});
