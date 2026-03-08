import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useI18n } from "@/src/context/LanguageContext";
import { ThemeMode, useAppTheme } from "@/src/context/ThemeContext";

type ThemeModeSelectorProps = {
  compact?: boolean;
};

export function ThemeModeSelector({ compact = false }: ThemeModeSelectorProps) {
  const { colors, resolvedTheme, setThemeMode, themeMode } = useAppTheme();
  const { t } = useI18n();

  const options = [
    {
      value: "system" as ThemeMode,
      label: t("System"),
      icon: "smartphone" as const,
      description: t("Follow device setting"),
    },
    {
      value: "light" as ThemeMode,
      label: t("Light"),
      icon: "sun" as const,
      description: t("Always use light mode"),
    },
    {
      value: "dark" as ThemeMode,
      label: t("Dark"),
      icon: "moon" as const,
      description: t("Always use dark mode"),
    },
  ];

  if (compact) {
    return (
      <View style={styles.compactRow}>
        {options.map((option) => {
          const isActive = themeMode === option.value;
          return (
            <Pressable
              key={option.value}
              onPress={() => setThemeMode(option.value)}
              style={({ pressed }) => [
                styles.compactChip,
                {
                  backgroundColor: isActive ? colors.tint : colors.background,
                  borderColor: isActive ? colors.tint : colors.border,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Feather
                name={option.icon}
                size={13}
                color={isActive ? "#FFFFFF" : colors.textSecondary}
              />
              <Text
                style={[
                  styles.compactText,
                  { color: isActive ? "#FFFFFF" : colors.textSecondary },
                ]}
                numberOfLines={1}
                ellipsizeMode="clip"
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    );
  }

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          shadowColor: colors.cardShadow,
        },
      ]}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>{t("Appearance")}</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {t("Switch manually between light, dark, or system theme.")}
        </Text>
      </View>

      <View style={styles.options}>
        {options.map((option) => {
          const isActive = themeMode === option.value;
          return (
            <Pressable
              key={option.value}
              onPress={() => setThemeMode(option.value)}
              style={({ pressed }) => [
                styles.option,
                {
                  backgroundColor: isActive ? colors.tint : colors.background,
                  borderColor: isActive ? colors.tint : colors.border,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <View style={styles.optionTopRow}>
                <Feather
                  name={option.icon}
                  size={16}
                  color={isActive ? "#FFFFFF" : colors.textSecondary}
                />
                <Text style={[styles.optionLabel, { color: isActive ? "#FFFFFF" : colors.text }]}>
                  {option.label}
                </Text>
              </View>
              <Text
                style={[
                  styles.optionDescription,
                  { color: isActive ? "rgba(255,255,255,0.8)" : colors.textSecondary },
                ]}
              >
                {option.description}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.currentMode, { color: colors.textTertiary }]}>
        {t("Current theme: {theme}", {
          theme: resolvedTheme === "dark" ? t("Dark") : t("Light"),
        })}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    padding: 16,
    gap: 14,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  header: { gap: 4 },
  title: { fontSize: 16, fontFamily: "Inter_700Bold" },
  subtitle: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18 },
  options: { gap: 10 },
  option: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 6,
  },
  optionTopRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  optionLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  optionDescription: { fontSize: 12, fontFamily: "Inter_400Regular" },
  currentMode: { fontSize: 12, fontFamily: "Inter_500Medium" },
  compactRow: { flexDirection: "row", gap: 8, flexWrap: "nowrap" },
  compactChip: {
    flex: 1,
    minWidth: 0,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  compactText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
});
