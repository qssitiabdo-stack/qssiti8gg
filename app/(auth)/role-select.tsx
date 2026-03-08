import React, { useState } from "react";
import { View, Text, StyleSheet, Pressable, Platform } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useSharedValue,
  withSpring,
  useAnimatedStyle,
} from "react-native-reanimated";
import { Feather } from "@expo/vector-icons";
import { useI18n } from "@/src/context/LanguageContext";
import { useAppTheme } from "@/src/context/ThemeContext";
import { UserRole } from "@/src/types";
import { AppColors } from "@/constants/colors";

export default function RoleSelectScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const { colors: C } = useAppTheme();
  const [selected, setSelected] = useState<UserRole | null>(null);

  function handleContinue() {
    if (!selected) return;
    router.push({ pathname: "/(auth)/sign-up", params: { role: selected } });
  }

  return (
    <LinearGradient colors={["#1A1A2E", "#0F0F23"]} style={styles.container}>
      <View
        style={[
          styles.content,
          {
            paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 24,
            paddingBottom: insets.bottom + 24,
          },
        ]}
      >
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.6 : 1 }]}
        >
          <Feather name="arrow-left" size={22} color="#9CA3AF" />
        </Pressable>

        <View style={styles.header}>
          <Text style={[styles.badge, { color: C.accent }]}>HALAQ.ma</Text>
          <Text style={styles.title}>{t("I am a...")}</Text>
          <Text style={styles.subtitle}>{t("Choose your role to get the right experience")}</Text>
        </View>

        <View style={styles.cards}>
          <RoleCard
            role="client"
            title={t("Client")}
            description={t("Book barbers, manage appointments & discover top shops near you.")}
            icon="user"
            isSelected={selected === "client"}
            onPress={() => setSelected("client")}
            C={C}
          />
          <RoleCard
            role="barber"
            title={t("Barber")}
            description={t("Manage your calendar, grow your clientele & get paid faster.")}
            icon="scissors"
            isSelected={selected === "barber"}
            onPress={() => setSelected("barber")}
            C={C}
          />
        </View>

        <View style={styles.footer}>
          <Pressable
            onPress={handleContinue}
            disabled={!selected}
            style={({ pressed }) => [
              styles.continueBtn,
              {
                opacity: !selected ? 0.4 : pressed ? 0.9 : 1,
                transform: [{ scale: pressed && selected ? 0.97 : 1 }],
              },
            ]}
          >
            <LinearGradient
              colors={[C.accentGradientStart, C.accentGradientEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.continueGradient}
            >
              <Text style={styles.continueText}>{t("Continue")}</Text>
              <Feather name="arrow-right" size={18} color="#fff" />
            </LinearGradient>
          </Pressable>

          <View style={styles.signinRow}>
            <Text style={styles.signinText}>{t("Already have an account?")}</Text>
            <Pressable onPress={() => router.push("/(auth)/sign-in")}>
              <Text style={[styles.signinLink, { color: C.accent }]}>{t("Sign in")}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </LinearGradient>
  );
}

function RoleCard({
  role,
  title,
  description,
  icon,
  isSelected,
  onPress,
  C,
}: {
  role: UserRole;
  title: string;
  description: string;
  icon: "user" | "scissors";
  isSelected: boolean;
  onPress: () => void;
  C: AppColors;
}) {
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      onPress={() => {
        scale.value = withSpring(0.97, {}, () => {
          scale.value = withSpring(1);
        });
        onPress();
      }}
    >
      <Animated.View
        style={[
          styles.roleCard,
          isSelected && [styles.roleCardSelected, { borderColor: C.accent }],
          animStyle,
        ]}
      >
        <View
          style={[
            styles.roleIcon,
            { backgroundColor: isSelected ? C.accent : "#1F2037" },
          ]}
        >
          <Feather name={icon} size={28} color={isSelected ? "#fff" : "#6B7280"} />
        </View>

        <View style={styles.roleInfo}>
          <Text style={[styles.roleTitle, isSelected && styles.roleTitleSelected]}>
            {title}
          </Text>
          <Text style={styles.roleDesc}>{description}</Text>
        </View>

        <View style={[styles.radioOuter, isSelected && { borderColor: C.accent }]}>
          {isSelected && <View style={[styles.radioInner, { backgroundColor: C.accent }]} />}
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, paddingHorizontal: 24, gap: 24 },
  backBtn: { width: 40, height: 40, justifyContent: "center" },
  header: { gap: 10 },
  badge: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 2,
    textTransform: "uppercase",
  },
  title: {
    fontSize: 34,
    color: "#F9FAFB",
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    color: "#9CA3AF",
    fontFamily: "Inter_400Regular",
    lineHeight: 22,
  },
  cards: { gap: 14, flex: 1 },
  roleCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    backgroundColor: "#1A1A2E",
    borderRadius: 20,
    padding: 20,
    borderWidth: 1.5,
    borderColor: "#374151",
  },
  roleCardSelected: {
    backgroundColor: "#1F0A12",
  },
  roleIcon: {
    width: 60,
    height: 60,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  roleInfo: { flex: 1, gap: 4 },
  roleTitle: {
    fontSize: 18,
    color: "#9CA3AF",
    fontFamily: "Inter_600SemiBold",
  },
  roleTitleSelected: { color: "#F9FAFB" },
  roleDesc: {
    fontSize: 13,
    color: "#6B7280",
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: "#374151",
    alignItems: "center",
    justifyContent: "center",
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  footer: { gap: 20 },
  continueBtn: { borderRadius: 14, overflow: "hidden" },
  continueGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    gap: 8,
  },
  continueText: {
    color: "#fff",
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  signinRow: { flexDirection: "row", justifyContent: "center", gap: 6, alignItems: "center" },
  signinText: { fontSize: 14, color: "#6B7280", fontFamily: "Inter_400Regular" },
  signinLink: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
});
