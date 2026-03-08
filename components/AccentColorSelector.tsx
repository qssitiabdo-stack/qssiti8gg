import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useAppTheme } from "@/src/context/ThemeContext";
import { useI18n } from "@/src/context/LanguageContext";
import { AccentColorKey, ACCENT_PRESETS } from "@/constants/colors";
import * as Haptics from "expo-haptics";

const COLOR_ROWS: { key: AccentColorKey; label: string }[][] = [
  [
    { key: "red", label: "Red" },
    { key: "coral", label: "Coral" },
    { key: "rose", label: "Rose" },
    { key: "pink", label: "Pink" },
    { key: "fuchsia", label: "Fuchsia" },
    { key: "purple", label: "Purple" },
    { key: "violet", label: "Violet" },
  ],
  [
    { key: "indigo", label: "Indigo" },
    { key: "blue", label: "Blue" },
    { key: "sky", label: "Sky" },
    { key: "cyan", label: "Cyan" },
    { key: "teal", label: "Teal" },
    { key: "emerald", label: "Emerald" },
    { key: "green", label: "Green" },
  ],
  [
    { key: "lime", label: "Lime" },
    { key: "yellow", label: "Yellow" },
    { key: "amber", label: "Amber" },
    { key: "orange", label: "Orange" },
    { key: "slate", label: "Slate" },
  ],
];

const ALL_OPTIONS = COLOR_ROWS.flat();

export function AccentColorSelector({ compact }: { compact?: boolean }) {
  const { accentColor, setAccentColor, colors: C, isDark } = useAppTheme();
  const { t } = useI18n();

  const activePreset = ACCENT_PRESETS[accentColor];
  const activeDisplayColor = isDark ? activePreset.dark : activePreset.main;
  const activeLabel = ALL_OPTIONS.find((o) => o.key === accentColor)?.label || accentColor;

  if (compact) {
    return (
      <View style={styles.compactWrap}>
        <View style={styles.compactRow}>
          {ALL_OPTIONS.map((option) => {
            const preset = ACCENT_PRESETS[option.key];
            const color = isDark ? preset.dark : preset.main;
            const isActive = accentColor === option.key;
            return (
              <Pressable
                key={option.key}
                accessibilityLabel={option.label}
                accessibilityRole="button"
                onPress={() => {
                  Haptics.selectionAsync();
                  setAccentColor(option.key);
                }}
                style={[
                  styles.compactCircle,
                  {
                    backgroundColor: color,
                    borderColor: isActive ? C.text : "transparent",
                    borderWidth: isActive ? 2.5 : 0,
                  },
                ]}
              >
                {isActive && <Feather name="check" size={12} color="#fff" />}
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <View style={[styles.previewCard, { backgroundColor: C.surface, borderColor: C.borderLight }]}>
        <View style={[styles.previewStrip, { backgroundColor: activeDisplayColor }]} />
        <View style={styles.previewContent}>
          <View style={[styles.previewDot, { backgroundColor: activeDisplayColor }]} />
          <View style={styles.previewTextWrap}>
            <Text style={[styles.previewLabel, { color: C.text }]}>{t(activeLabel)}</Text>
            <Text style={[styles.previewHex, { color: C.textSecondary }]}>{activeDisplayColor.toUpperCase()}</Text>
          </View>
          <View style={[styles.previewBadge, { backgroundColor: activeDisplayColor + "18" }]}>
            <Feather name="check-circle" size={14} color={activeDisplayColor} />
            <Text style={[styles.previewBadgeText, { color: activeDisplayColor }]}>{t("Active")}</Text>
          </View>
        </View>
      </View>

      <View style={[styles.gridCard, { backgroundColor: C.surface, borderColor: C.borderLight }]}>
        {COLOR_ROWS.map((row, rowIdx) => (
          <View key={rowIdx} style={styles.gridRow}>
            {row.map((option) => {
              const preset = ACCENT_PRESETS[option.key];
              const color = isDark ? preset.dark : preset.main;
              const isActive = accentColor === option.key;
              return (
                <Pressable
                  key={option.key}
                  accessibilityLabel={option.label}
                  accessibilityRole="button"
                  onPress={() => {
                    Haptics.selectionAsync();
                    setAccentColor(option.key);
                  }}
                  style={({ pressed }) => [
                    styles.swatch,
                    {
                      backgroundColor: color,
                      opacity: pressed ? 0.7 : 1,
                      transform: [{ scale: isActive ? 1.15 : pressed ? 0.92 : 1 }],
                    },
                    isActive && {
                      borderWidth: 2.5,
                      borderColor: isDark ? "#fff" : "#1A1A2E",
                    },
                  ]}
                >
                  {isActive && (
                    <View style={styles.checkWrap}>
                      <Feather name="check" size={13} color="#fff" />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  compactWrap: {},
  compactRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  compactCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  previewCard: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
  },
  previewStrip: {
    height: 6,
    width: "100%",
  },
  previewContent: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  previewDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  previewTextWrap: {
    flex: 1,
  },
  previewLabel: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  previewHex: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 1,
  },
  previewBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  previewBadgeText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
  gridCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  gridRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 10,
  },
  swatch: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  checkWrap: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "rgba(0,0,0,0.3)",
    alignItems: "center",
    justifyContent: "center",
  },
});
