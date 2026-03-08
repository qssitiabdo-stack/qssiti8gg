import React from "react";
import { Feather } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { useI18n } from "@/src/context/LanguageContext";
import { useAppTheme } from "@/src/context/ThemeContext";
import { LanguageSelector } from "@/components/LanguageSelector";
import { ThemeModeSelector } from "@/components/ThemeModeSelector";
import { AccentColorSelector } from "@/components/AccentColorSelector";

export function QuickPreferencesCard() {
  const { colors } = useAppTheme();
  const { t } = useI18n();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          shadowColor: colors.cardShadow,
        },
      ]}
    >
      <View style={styles.header}>
        <View style={[styles.headerIcon, { backgroundColor: colors.borderLight }]}>
          <Feather name="settings" size={14} color={colors.textSecondary} />
        </View>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {t("Appearance")} + {t("Language")}
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{t("Appearance")}</Text>
        <ThemeModeSelector compact />
      </View>

      <View style={[styles.divider, { backgroundColor: colors.borderLight }]} />

      <View style={styles.section}>
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{t("Accent Color")}</Text>
        <AccentColorSelector compact />
      </View>

      <View style={[styles.divider, { backgroundColor: colors.borderLight }]} />

      <View style={styles.section}>
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{t("Language")}</Text>
        <LanguageSelector compact />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 10,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  header: { flexDirection: "row", alignItems: "center", gap: 8 },
  headerIcon: {
    width: 24,
    height: 24,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontSize: 13, fontFamily: "Inter_700Bold", letterSpacing: 0.2 },
  section: { gap: 8 },
  sectionLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.3 },
  divider: { height: 1 },
});
