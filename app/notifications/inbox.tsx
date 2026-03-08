import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useAuth } from "@/src/context/AuthContext";
import { AppNotification } from "@/src/types";
import { useI18n } from "@/src/context/LanguageContext";
import { useAppTheme } from "@/src/context/ThemeContext";
import { useNotifications } from "@/src/context/NotificationContext";

export default function NotificationsInboxScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { t } = useI18n();
  const { colors: C } = useAppTheme();
  const { getUserNotifications, getUnreadCount, markAsRead, markAllAsRead, isLoading } = useNotifications();

  const userNotifications = user ? getUserNotifications(user.id) : [];
  const unreadCount = user ? getUnreadCount(user.id) : 0;

  function handleBack() {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(user?.role === "barber" ? "/(barber)" : "/(client)");
  }

  async function handleOpenNotification(notification: AppNotification) {
    if (!notification.isRead) {
      await markAsRead(notification.id);
    }
  }

  async function handleMarkAllRead() {
    if (!user) return;
    await markAllAsRead(user.id);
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
          <Text style={[styles.title, { color: C.text }]}>{t("Notifications")}</Text>
          <Text style={[styles.subtitle, { color: C.textSecondary }]}>
            {t("Incoming Notifications")}
          </Text>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: C.surface }]}>
        <View style={styles.notificationHeaderRow}>
          <Text style={[styles.sectionTitle, { color: C.text }]}>{t("Incoming Notifications")}</Text>
          {unreadCount > 0 ? (
            <Pressable onPress={handleMarkAllRead} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
              <Text style={[styles.markAllText, { color: C.accent }]}>{t("Mark all as read")}</Text>
            </Pressable>
          ) : null}
        </View>

        {isLoading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="small" color={C.accent} />
          </View>
        ) : userNotifications.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={[styles.emptyTitle, { color: C.text }]}>{t("No notifications yet")}</Text>
            <Text style={[styles.emptyDescription, { color: C.textSecondary }]}>
              {t("Notifications will appear here as bookings change.")}
            </Text>
          </View>
        ) : (
          <View style={styles.notificationList}>
            {userNotifications.map((notification, index) => (
              <React.Fragment key={notification.id}>
                <Pressable
                  onPress={() => handleOpenNotification(notification)}
                  style={({ pressed }) => [styles.notificationItem, { opacity: pressed ? 0.72 : 1 }]}
                >
                  <View style={styles.notificationTextWrap}>
                    <View style={styles.notificationTitleRow}>
                      <Text style={[styles.notificationTitle, { color: C.text }]} numberOfLines={1}>
                        {notification.title}
                      </Text>
                      {!notification.isRead ? <View style={[styles.unreadDot, { backgroundColor: C.accent }]} /> : null}
                    </View>
                    <Text style={[styles.notificationBody, { color: C.textSecondary }]} numberOfLines={2}>
                      {notification.body}
                    </Text>
                    <Text style={[styles.notificationTime, { color: C.textTertiary }]}>
                      {formatNotificationTime(notification.createdAt)}
                    </Text>
                  </View>
                </Pressable>
                {index < userNotifications.length - 1 ? (
                  <View style={[styles.divider, { backgroundColor: C.borderLight }]} />
                ) : null}
              </React.Fragment>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

function formatNotificationTime(iso: string) {
  const now = Date.now();
  const ts = new Date(iso).getTime();
  const diffMs = Math.max(0, now - ts);
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "now";
  if (diffMin < 60) return `${diffMin}m`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d`;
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
  sectionTitle: { fontSize: 14, fontFamily: "Inter_700Bold" },
  notificationHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 8,
    paddingBottom: 6,
  },
  markAllText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  loadingWrap: { alignItems: "center", justifyContent: "center", paddingVertical: 24 },
  emptyWrap: { alignItems: "center", paddingVertical: 18, gap: 4 },
  emptyTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  emptyDescription: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "center" },
  notificationList: { paddingBottom: 2 },
  notificationItem: { paddingVertical: 10 },
  notificationTextWrap: { gap: 3 },
  notificationTitleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  notificationTitle: { flex: 1, fontSize: 13, fontFamily: "Inter_600SemiBold" },
  unreadDot: { width: 8, height: 8, borderRadius: 4 },
  notificationBody: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18 },
  notificationTime: { fontSize: 11, fontFamily: "Inter_500Medium" },
  divider: { height: 1 },
});
