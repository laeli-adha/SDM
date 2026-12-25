import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { Settings } from "../types";

type Props = {
  settings: Settings;
  userId: string;
  onCurrencyChange: (currency: string) => void;
  onThemeChange: (theme: "light" | "dark") => void;
  onGuardChange: (enabled: boolean) => void;
};

const currencyOptions = [
  { value: "rupiah", label: "Rupiah" },
  { value: "USD", label: "USD" },
  { value: "SGD", label: "SGD" },
  { value: "MYR", label: "MYR" },
  { value: "EUR", label: "EUR" },
];

export default function PreferencesPage({ settings, userId, onCurrencyChange, onThemeChange, onGuardChange }: Props) {
  return (
    <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
      <View>
        <Text style={styles.introTitle}>Preferensi aplikasi</Text>
        <Text style={styles.introCopy}>Atur tampilan dan mata uang untuk ruang Saku-mu.</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Mata uang</Text>
        <Text style={styles.sectionCopy}>Digunakan untuk saldo dan transaksi.</Text>
        <View style={styles.options}>
          {currencyOptions.map((currency) => (
            <Option
              key={currency.value}
              label={currency.label}
              selected={settings.currency === currency.value}
              onPress={() => onCurrencyChange(currency.value)}
            />
          ))}
        </View>
        <View style={styles.divider} />
        <Text style={styles.sectionTitle}>Tema</Text>
        <Text style={styles.sectionCopy}>Pilih tampilan yang nyaman digunakan.</Text>
        <View style={styles.options}>
          <Option label="Terang" selected={settings.theme === "light"} onPress={() => onThemeChange("light")} />
          <Option label="Gelap" selected={settings.theme === "dark"} onPress={() => onThemeChange("dark")} />
        </View>
      </View>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Ruang & data</Text>
        <Text style={styles.sectionCopy}>ID pengguna</Text>
        <Text style={styles.userId}>{userId}</Text>
        <Text style={styles.localCopy}>Data tersimpan offline di perangkat ini.</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Pengaman transaksi</Text>
        <Text style={styles.sectionCopy}>Cegah transaksi yang membuat saldo wallet menjadi minus.</Text>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: settings.preventNegativeBalance }}
          onPress={() => onGuardChange(!settings.preventNegativeBalance)}
          style={styles.guardOption}
        >
          <View style={[styles.checkbox, settings.preventNegativeBalance && styles.checkboxChecked]}>
            {settings.preventNegativeBalance ? <Text style={styles.checkboxMark}>✓</Text> : null}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.guardLabel}>Cegah saldo minus</Text>
            <Text style={styles.guardHelp}>Transaksi yang menurunkan saldo dan membuatnya minus, termasuk pengeluaran atau transfer keluar, akan ditolak.</Text>
          </View>
        </Pressable>
      </View>
    </ScrollView>
  );
}

function Option({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.option, selected && styles.optionSelected]}>
      <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{label}</Text>
      {selected ? <Text style={styles.check}>✓</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scrollView: { flex: 1 },
  content: { gap: 16, paddingBottom: 35 },
  introTitle: { color: "#2b3930", fontWeight: "700", fontSize: 16 },
  introCopy: { color: "#7d8982", fontSize: 12, marginTop: 5, lineHeight: 18 },
  card: { maxWidth: 620, width: "100%", padding: 19, backgroundColor: "#fff", borderWidth: 1, borderColor: "#e8ece8", borderRadius: 14 },
  sectionTitle: { color: "#344139", fontWeight: "700", fontSize: 13 },
  sectionCopy: { color: "#89948d", fontSize: 11, marginTop: 4 },
  options: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 13 },
  option: { minWidth: 85, borderWidth: 1, borderColor: "#e0e6e1", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 },
  optionSelected: { borderColor: "#267457", backgroundColor: "#e9f3ed" },
  optionText: { color: "#606e66", fontSize: 11, fontWeight: "600" },
  optionTextSelected: { color: "#267457" },
  check: { color: "#267457", fontSize: 11, fontWeight: "800" },
  divider: { height: 1, backgroundColor: "#edf0ed", marginVertical: 20 },
  userId: { color: "#344139", fontSize: 13, fontWeight: "700", marginTop: 10 },
  localCopy: { color: "#89948d", fontSize: 11, marginTop: 6 },
  guardOption: { flexDirection: "row", alignItems: "flex-start", gap: 11, marginTop: 15 },
  checkbox: { width: 21, height: 21, borderWidth: 1, borderColor: "#bdc8c0", borderRadius: 5, alignItems: "center", justifyContent: "center", marginTop: 1 },
  checkboxChecked: { backgroundColor: "#267457", borderColor: "#267457" },
  checkboxMark: { color: "#fff", fontSize: 14, lineHeight: 17, fontWeight: "800" },
  guardLabel: { color: "#344139", fontSize: 12, fontWeight: "700" },
  guardHelp: { color: "#89948d", fontSize: 10, lineHeight: 15, marginTop: 4 },
});
