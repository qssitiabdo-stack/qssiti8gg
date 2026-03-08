import React from "react";
import { Feather } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useI18n } from "@/src/context/LanguageContext";
import { APP_LANGUAGES, AppLanguage, getLanguageLabel } from "@/src/lib/localization";
import { useAppTheme } from "@/src/context/ThemeContext";

const OPTION_ICONS: Record<AppLanguage, React.ComponentProps<typeof Feather>["name"]> = {
  en: "type",
  ar: "align-right",
  fr: "globe",
};

const OPTION_DESCRIPTIONS: Record<AppLanguage, string> = {
  en: "App content in English",
  ar: "Interface in Arabic with RTL layout",
  fr: "App content in French",
};

type LanguageSelectorProps = {
  compact?: boolean;
};

export function LanguageSelector({ compact = false }: LanguageSelectorProps) {
  const { colors } = useAppTheme();
  const { language, setLanguage, t } = useI18n();

  if (compact) {
    return (
      <View style={styles.compactRow}>
        {APP_LANGUAGES.map((option) => {
          const isActive = language === option;
          return (
            <Pressable
              key={option}
              onPress={() => setLanguage(option)}
              style={({ pressed }) => [
                styles.compactChip,
                {
                  backgroundColor: isActive ? colors.tint : colors.background,
                  borderColor: isActive ? colors.tint : colors.border,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.compactText,
                  { color: isActive ? "#FFFFFF" : colors.textSecondary },
                ]}
              >
                {getLanguageLabel(option, language)}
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
        <Text style={[styles.title, { color: colors.text }]}>{t("Language")}</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {t("Choose your app language.")}
        </Text>
      </View>

      <View style={styles.options}>
        {APP_LANGUAGES.map((option) => {
          const isActive = language === option;
          return (
            <Pressable
              key={option}
              onPress={() => setLanguage(option)}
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
                  name={OPTION_ICONS[option]}
                  size={16}
                  color={isActive ? "#FFFFFF" : colors.textSecondary}
                />
                <Text style={[styles.optionLabel, { color: isActive ? "#FFFFFF" : colors.text }]}>
                  {getLanguageLabel(option, language)}
                </Text>
              </View>
              <Text
                style={[
                  styles.optionDescription,
                  { color: isActive ? "rgba(255,255,255,0.8)" : colors.textSecondary },
                ]}
              >
                {t(OPTION_DESCRIPTIONS[option])}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.currentLanguage, { color: colors.textTertiary }]}>
        {t("Current language: {language}", {
          language: getLanguageLabel(language, language),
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
  currentLanguage: { fontSize: 12, fontFamily: "Inter_500Medium" },
  compactRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  compactChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  compactText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
});
