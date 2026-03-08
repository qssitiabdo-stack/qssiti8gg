import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  Platform,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import { useAuth } from "@/src/context/AuthContext";
import { useI18n } from "@/src/context/LanguageContext";
import { useAppTheme } from "@/src/context/ThemeContext";
import { useAlert } from "@/src/context/AlertContext";
import { UserRole } from "@/src/types";

export default function SignUpScreen() {
  const insets = useSafeAreaInsets();
  const { role } = useLocalSearchParams<{ role: UserRole }>();
  const { signUp } = useAuth();
  const { t } = useI18n();
  const { colors: C } = useAppTheme();
  const { showAlert } = useAlert();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string }>({});

  function validate() {
    const e: typeof errors = {};
    if (!name.trim() || name.trim().length < 2) e.name = t("Enter your full name");
    if (!email.trim()) e.email = t("Email is required");
    else if (!/\S+@\S+\.\S+/.test(email)) e.email = t("Invalid email address");
    if (!password || password.length < 6) e.password = t("Password must be at least 6 characters");
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSignUp() {
    if (!validate()) return;
    setLoading(true);
    try {
      const safeRole = (role === "barber") ? "barber" : "client";
      await signUp(name.trim(), email.trim(), password, safeRole);
    } catch (err: any) {
      showAlert({ title: t("Sign Up Failed"), message: err.message || t("Something went wrong."), type: "error" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <LinearGradient colors={["#1A1A2E", "#0F0F23"]} style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 24,
            paddingBottom: insets.bottom + 40,
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.6 : 1 }]}
        >
          <Feather name="arrow-left" size={22} color="#9CA3AF" />
        </Pressable>

        <View style={styles.header}>
          <View style={[styles.roleChip, { backgroundColor: C.accent + "20" }]}>
            <Feather name={role === "barber" ? "scissors" : "user"} size={12} color={C.accent} />
            <Text style={[styles.roleChipText, { color: C.accent }]}>{role === "barber" ? t("Barber") : t("Client")}</Text>
          </View>
          <Text style={styles.title}>{t("Create your\naccount")}</Text>
          <Text style={styles.subtitle}>{t("Join HALAQ and start your journey")}</Text>
        </View>

        <View style={styles.form}>
          <InputField
            label={t("Full Name")}
            value={name}
            onChangeText={(t) => { setName(t); setErrors((e) => ({ ...e, name: undefined })); }}
            placeholder="Mohamed Alami"
            autoCapitalize="words"
            error={errors.name}
            selectionColor={C.accent}
          />

          <InputField
            label={t("Email")}
            value={email}
            onChangeText={(t) => { setEmail(t); setErrors((e) => ({ ...e, email: undefined })); }}
            placeholder="your@email.com"
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.email}
            selectionColor={C.accent}
          />

          <InputField
            label={t("Password")}
            value={password}
            onChangeText={(t) => { setPassword(t); setErrors((e) => ({ ...e, password: undefined })); }}
            placeholder={t("Min. 6 characters")}
            secureTextEntry={!showPassword}
            error={errors.password}
            selectionColor={C.accent}
            rightIcon={
              <Pressable onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
                <Feather name={showPassword ? "eye-off" : "eye"} size={18} color="#6B7280" />
              </Pressable>
            }
          />

          <Pressable
            onPress={handleSignUp}
            disabled={loading}
            style={({ pressed }) => [
              styles.submitBtn,
              { opacity: loading ? 0.8 : pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
            ]}
          >
            <LinearGradient
              colors={[C.accentGradientStart, C.accentGradientEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.submitGradient}
            >
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.submitText}>{t("Create Account")}</Text>
              )}
            </LinearGradient>
          </Pressable>

          <Text style={styles.terms}>
            {t("By signing up, you agree to our")}{" "}
            <Text style={[styles.termsLink, { color: C.accent }]}>{t("Terms of Service")}</Text>
            {" "}&{" "}
            <Text style={[styles.termsLink, { color: C.accent }]}>{t("Privacy Policy")}</Text>
          </Text>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>{t("Already have an account?")}</Text>
          <Pressable onPress={() => router.push("/(auth)/sign-in")}>
            <Text style={[styles.footerLink, { color: C.accent }]}>{t("Sign in")}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

function InputField({
  label,
  error,
  rightIcon,
  ...props
}: {
  label: string;
  error?: string;
  rightIcon?: React.ReactNode;
} & React.ComponentProps<typeof TextInput>) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <View style={[styles.inputWrapper, error && styles.inputError]}>
        <TextInput
          style={styles.input}
          placeholderTextColor="#4B5563"
          {...props}
        />
        {rightIcon}
      </View>
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: 24, gap: 28 },
  backBtn: { width: 40, height: 40, justifyContent: "center" },
  header: { gap: 12 },
  roleChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    alignSelf: "flex-start",
  },
  roleChipText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  title: {
    fontSize: 36,
    color: "#F9FAFB",
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
    lineHeight: 44,
  },
  subtitle: {
    fontSize: 15,
    color: "#9CA3AF",
    fontFamily: "Inter_400Regular",
  },
  form: { gap: 16 },
  inputGroup: { gap: 6 },
  inputLabel: {
    fontSize: 12,
    color: "#9CA3AF",
    fontFamily: "Inter_500Medium",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1A1A2E",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#374151",
    paddingHorizontal: 16,
  },
  inputError: { borderColor: "#EF4444" },
  input: {
    flex: 1,
    paddingVertical: 16,
    color: "#F9FAFB",
    fontSize: 16,
    fontFamily: "Inter_400Regular",
  },
  eyeBtn: { padding: 4 },
  errorText: { fontSize: 12, color: "#EF4444", fontFamily: "Inter_400Regular", marginTop: 2 },
  submitBtn: { borderRadius: 14, overflow: "hidden", marginTop: 6 },
  submitGradient: {
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  submitText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  terms: { fontSize: 12, color: "#6B7280", textAlign: "center", lineHeight: 18 },
  termsLink: {},
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    alignItems: "center",
  },
  footerText: { fontSize: 14, color: "#6B7280", fontFamily: "Inter_400Regular" },
  footerLink: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
});
