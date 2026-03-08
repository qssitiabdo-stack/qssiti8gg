import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  Switch,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useAuth } from "@/src/context/AuthContext";
import { UserProfile } from "@/src/types";
import { useI18n } from "@/src/context/LanguageContext";
import { useAppTheme } from "@/src/context/ThemeContext";

type NotificationPreferenceKey =
  | "notifyBookingUpdates"
  | "notifyReminders"
  | "notifyMessages"
  | "notifyPromotions";

export default function NotificationSettingsScreen() {
  const insets = useSafeAreaInsets();
  const { user, updateProfile } = useAuth();
  const { t } = useI18n();
  const { colors: C } = useAppTheme();

  const notificationsEnabled = user?.notificationsEnabled ?? true;
  const notifyBookingUpdates = user?.notifyBookingUpdates ?? true;
  const notifyReminders = user?.notifyReminders ?? true;
  const notifyMessages = user?.notifyMessages ?? true;
  const notifyPromotions = user?.notifyPromotions ?? false;

  async function applyUpdates(updates: Partial<UserProfile>) {
    await Haptics.selectionAsync();
    await updateProfile(updates);
  }

  async function handleToggleMaster(value: boolean) {
    await applyUpdates({ notificationsEnabled: value });
  }

  async function handleTogglePreference(key: NotificationPreferenceKey, value: boolean) {
    const updates: Partial<UserProfile> = { [key]: value };
    if (value && !notificationsEnabled) {
      updates.notificationsEnabled = true;
    }
    await applyUpdates(updates);
  }

  function handleBack() {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(user?.role === "barber" ? "/(barber)/profile" : "/(client)/profile");
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: C.background }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16,
          paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 28,
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <Pressable
          onPress={handleBack}
          style={({ pressed }) => [styles.backButton, { backgroundColor: C.surface, opacity: pressed ? 0.7 : 1 }]}
        >
          <Feather name="chevron-left" size={20} color={C.text} />
        </Pressable>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: C.text }]}>{t("Notification Preferences")}</Text>
          <Text style={[styles.subtitle, { color: C.textSecondary }]}>
            {t("Control which alerts you receive")}
          </Text>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: C.surface }]}>
        <SettingRow
          title={t("Enable Notifications")}
          description={t("Turn all app notifications on or off")}
          value={notificationsEnabled}
          onValueChange={handleToggleMaster}
          C={C}
        />
      </View>

      <View style={[styles.card, { backgroundColor: C.surface }]}>
        <SettingRow
          title={t("Booking Updates")}
          description={t("Changes, confirmations, and cancellations")}
          value={notifyBookingUpdates}
          onValueChange={(next) => handleTogglePreference("notifyBookingUpdates", next)}
          disabled={!notificationsEnabled}
          C={C}
        />
        <View style={[styles.divider, { backgroundColor: C.borderLight }]} />
        <SettingRow
          title={t("Appointment Reminders")}
          description={t("Reminders before your upcoming appointments")}
          value={notifyReminders}
          onValueChange={(next) => handleTogglePreference("notifyReminders", next)}
          disabled={!notificationsEnabled}
          C={C}
        />
        <View style={[styles.divider, { backgroundColor: C.borderLight }]} />
        <SettingRow
          title={t("Messages")}
          description={t("Chats and direct updates")}
          value={notifyMessages}
          onValueChange={(next) => handleTogglePreference("notifyMessages", next)}
          disabled={!notificationsEnabled}
          C={C}
        />
        <View style={[styles.divider, { backgroundColor: C.borderLight }]} />
        <SettingRow
          title={t("Promotions")}
          description={t("Offers and marketing announcements")}
          value={notifyPromotions}
          onValueChange={(next) => handleTogglePreference("notifyPromotions", next)}
          disabled={!notificationsEnabled}
          C={C}
        />
      </View>
    </ScrollView>
  );
}

function SettingRow({
  title,
  description,
  value,
  onValueChange,
  disabled,
  C,
}: {
  title: string;
  description: string;
  value: boolean;
  onValueChange: (next: boolean) => void;
  disabled?: boolean;
  C: {
    text: string;
    textSecondary: string;
    accent: string;
  };
}) {
  return (
    <View style={styles.settingRow}>
      <View style={styles.settingTextWrap}>
        <Text style={[styles.settingTitle, { color: disabled ? C.textSecondary : C.text }]}>{title}</Text>
        <Text style={[styles.settingDescription, { color: C.textSecondary }]}>{description}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: "#94A3B8", true: C.accent }}
        thumbColor="#fff"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 14 },
  headerRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTextWrap: { flex: 1 },
  title: { fontSize: 20, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  subtitle: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 3 },
  card: { borderRadius: 16, paddingHorizontal: 14, paddingVertical: 6 },
  settingRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingVertical: 12 },
  settingTextWrap: { flex: 1, gap: 3 },
  settingTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  settingDescription: { fontSize: 12, fontFamily: "Inter_400Regular" },
  divider: { height: 1 },
});
