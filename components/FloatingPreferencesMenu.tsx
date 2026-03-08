import React, { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { LanguageSelector } from "@/components/LanguageSelector";
import { ThemeModeSelector } from "@/components/ThemeModeSelector";
import { AccentColorSelector } from "@/components/AccentColorSelector";
import { useI18n } from "@/src/context/LanguageContext";
import { useAppTheme } from "@/src/context/ThemeContext";

type FloatingPreferencesMenuProps = {
  top: number;
};

export function FloatingPreferencesMenu({ top }: FloatingPreferencesMenuProps) {
  const { colors } = useAppTheme();
  const { isRTL, t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const panelPositionStyle = {
    top: top + 50,
    left: isRTL ? undefined : 16,
    right: isRTL ? 16 : undefined,
  };

  return (
    <>
      <View
        pointerEvents="box-none"
        style={[
          styles.container,
          {
            top,
            left: isRTL ? undefined : 16,
            right: isRTL ? 16 : undefined,
          },
        ]}
      >
        <Pressable
          onPress={() => setIsOpen((prev) => !prev)}
          style={({ pressed }) => [
            styles.trigger,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              shadowColor: colors.cardShadow,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Feather name={isOpen ? "x" : "menu"} size={18} color={colors.text} />
        </Pressable>
      </View>

      <Modal
        visible={isOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsOpen(false)}
      >
        <View style={styles.modalRoot}>
          <Pressable style={styles.backdrop} onPress={() => setIsOpen(false)} />
          <View
            style={[
              styles.panel,
              panelPositionStyle,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                shadowColor: colors.cardShadow,
              },
            ]}
          >
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
                {t("Appearance")}
              </Text>
              <ThemeModeSelector compact />
            </View>

            <View style={[styles.divider, { backgroundColor: colors.borderLight }]} />

            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
                {t("Accent Color")}
              </Text>
              <AccentColorSelector compact />
            </View>

            <View style={[styles.divider, { backgroundColor: colors.borderLight }]} />

            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
                {t("Language")}
              </Text>
              <LanguageSelector compact />
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    zIndex: 200,
    gap: 10,
  },
  trigger: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  modalRoot: {
    flex: 1,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "transparent",
  },
  panel: {
    position: "absolute",
    minWidth: 250,
    maxWidth: 320,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 10,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
  section: { gap: 8 },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.3,
  },
  divider: { height: 1 },
});
