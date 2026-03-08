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
import { Feather, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useAuth } from "@/src/context/AuthContext";
import { useBookings } from "@/src/context/BookingContext";
import { formatTime } from "@/src/data/seed";
import { Booking } from "@/src/types";
import Colors from "@/constants/colors";
import * as Haptics from "expo-haptics";
import { AppAvatar } from "@/components/AppAvatar";
import { useI18n } from "@/src/context/LanguageContext";
import { useAppTheme } from "@/src/context/ThemeContext";
import { useNotifications } from "@/src/context/NotificationContext";

export default function BarberDashboard() {
  const insets = useSafeAreaInsets();
  const { user, updateProfile } = useAuth();
  const { getBarberBookings, updateBookingStatus } = useBookings();
  const { colors: C } = useAppTheme();
  const { t } = useI18n();
  const { getUnreadCount } = useNotifications();
  const isOnline = user?.isOnline ?? true;

  const bookings = user ? getBarberBookings(user.id) : [];
  const todayStr = new Date().toISOString().split("T")[0];
  const todayBookings = bookings.filter((b) => b.date === todayStr && b.status !== "canceled");
  const upcomingBookings = bookings.filter((b) => b.status === "confirmed" || b.status === "pending");

  const totalEarnings = bookings
    .filter((b) => b.status === "completed")
    .reduce((sum, b) => sum + b.totalPrice, 0);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? t("Good morning") : hour < 18 ? t("Good afternoon") : t("Good evening");
  const userArea = [user?.district, user?.city].filter(Boolean).join(", ");
  const unreadCount = user ? getUnreadCount(user.id) : 0;

  async function handleToggleOnline(val: boolean) {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {
    }
    await updateProfile({ isOnline: val });
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: C.background }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16,
          paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 80,
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View>
          <Text style={[styles.greeting, { color: C.textSecondary }]}>{greeting}</Text>
          <Text style={[styles.name, { color: C.text }]}>{user?.name?.split(" ")[0] || t("Barber")}</Text>
          {userArea ? (
            <View style={styles.headerLocationRow}>
              <Ionicons name="location-outline" size={12} color={C.textTertiary} />
              <Text style={[styles.headerLocationText, { color: C.textSecondary }]} numberOfLines={1}>
                {userArea}
              </Text>
            </View>
          ) : null}
        </View>
        <View style={styles.headerActions}>
          <Pressable
            onPress={() => router.push("/notifications/inbox")}
            style={[
              styles.notificationButton,
              { backgroundColor: C.surface, borderColor: C.border },
            ]}
          >
            <Ionicons name="notifications-outline" size={20} color={C.text} />
            {unreadCount > 0 ? (
              <View style={[styles.notificationBadge, { backgroundColor: C.accent }]}>
                <Text style={styles.notificationBadgeText}>
                  {unreadCount > 99 ? "99+" : unreadCount}
                </Text>
              </View>
            ) : null}
          </Pressable>
          <Pressable
            onPress={() => router.push("/(barber)/profile")}
            style={styles.avatarButton}
          >
            <AppAvatar
              name={user?.name || "Barber"}
              avatarUri={user?.avatar}
              size={44}
              borderRadius={22}
              backgroundColor={C.accent}
              fontSize={16}
            />
          </Pressable>
        </View>
      </View>

      <View style={[styles.onlineCard, { backgroundColor: isOnline ? "#10B98115" : C.surface, borderColor: isOnline ? "#10B98140" : C.border }]}>
        <View style={styles.onlineLeft}>
          <View style={[styles.onlineDot, { backgroundColor: isOnline ? "#10B981" : "#6B7280" }]} />
          <View>
            <Text style={[styles.onlineTitle, { color: C.text }]}>
              {isOnline ? t("You are Online") : t("You are Offline")}
            </Text>
            <Text style={[styles.onlineDesc, { color: C.textSecondary }]}>
              {isOnline ? t("Accepting new bookings") : t("Not accepting bookings")}
            </Text>
          </View>
        </View>
        <Switch
          value={isOnline}
          onValueChange={handleToggleOnline}
          trackColor={{ false: "#374151", true: "#10B981" }}
          thumbColor="#fff"
        />
      </View>

      <View style={styles.statsGrid}>
        <StatCard
          value={upcomingBookings.length.toString()}
          label={t("Upcoming")}
          icon="calendar"
          gradient={[C.accentGradientStart, C.accentGradientEnd]}
        />
        <StatCard
          value={todayBookings.length.toString()}
          label={t("Today")}
          icon="clock"
          gradient={["#3B82F6", "#1D4ED8"]}
        />
        <StatCard
          value={`${totalEarnings}`}
          label={t("Earned (MAD)")}
          icon="trending-up"
          gradient={["#10B981", "#059669"]}
        />
        <StatCard
          value={typeof user?.rating === "number" ? user.rating.toFixed(1) : "0.0"}
          label={t("Rating")}
          icon="star"
          gradient={["#F59E0B", "#D97706"]}
        />
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: C.text }]}>{t("Today's Schedule")}</Text>
          <Text style={[styles.sectionSub, { color: C.textSecondary }]}>
            {t(
              todayBookings.length === 1 ? "{count} appointment" : "{count} appointments",
              { count: todayBookings.length }
            )}
          </Text>
        </View>

        {todayBookings.length === 0 ? (
          <View style={[styles.emptyToday, { backgroundColor: C.surface }]}>
            <Feather name="sun" size={32} color={C.textTertiary} />
            <Text style={[styles.emptyTodayTitle, { color: C.text }]}>{t("No appointments today")}</Text>
            <Text style={[styles.emptyTodayDesc, { color: C.textSecondary }]}>
              {t("Enjoy your free day or share your availability")}
            </Text>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {todayBookings.map((booking) => (
              <TodayBookingCard
                key={booking.id}
                booking={booking}
                onComplete={() => updateBookingStatus(booking.id, "completed")}
                C={C}
              />
            ))}
          </View>
        )}
      </View>

      <View style={[styles.tipCard, { backgroundColor: C.accent + "10", borderColor: C.accent + "30" }]}>
        <Feather name="zap" size={18} color={C.accent} />
        <Text style={[styles.tipText, { color: C.accent }]}>
          {t("Pro tip: Keep your availability up to date to attract more clients.")}
        </Text>
      </View>
    </ScrollView>
  );
}

function StatCard({
  value,
  label,
  icon,
  gradient,
}: {
  value: string;
  label: string;
  icon: string;
  gradient: [string, string];
}) {
  return (
    <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.statCard}>
      <Feather name={icon as any} size={18} color="#ffffff90" />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </LinearGradient>
  );
}

function TodayBookingCard({
  booking,
  onComplete,
  C,
}: {
  booking: Booking;
  onComplete: () => void;
  C: (typeof Colors)["light"];
}) {
  const { t } = useI18n();
  return (
    <View style={[styles.todayCard, { backgroundColor: C.surface }]}>
      <View style={[styles.timeSlot, { backgroundColor: C.accent + "15" }]}>
        <Text style={[styles.timeSlotText, { color: C.accent }]}>{formatTime(booking.time)}</Text>
      </View>

      <View style={styles.todayInfo}>
        <Text style={[styles.todayClientName, { color: C.text }]}>{booking.clientName}</Text>
        <Text style={[styles.todayServiceName, { color: C.textSecondary }]}>{t(booking.serviceName)}</Text>
        <Text style={[styles.todayDuration, { color: C.textTertiary }]}>{booking.duration} {t("min")}</Text>
      </View>

      <View style={styles.todayRight}>
        <Text style={[styles.todayPrice, { color: C.text }]}>{booking.totalPrice} MAD</Text>
        {booking.status === "confirmed" && (
          <Pressable
            onPress={onComplete}
            style={({ pressed }) => [styles.doneBtn, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Feather name="check" size={14} color="#10B981" />
          </Pressable>
        )}
        {booking.status === "completed" && (
          <View style={styles.completedBadge}>
            <Text style={styles.completedText}>{t("Done")}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 20 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  greeting: { fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 2 },
  name: { fontSize: 24, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  headerLocationRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 3, maxWidth: 220 },
  headerLocationText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 10 },
  notificationButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  notificationBadge: {
    position: "absolute",
    right: -3,
    top: -3,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  notificationBadgeText: { color: "#fff", fontSize: 9, fontFamily: "Inter_700Bold" },
  avatarButton: { borderRadius: 22 },
  onlineCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  onlineLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  onlineDot: { width: 10, height: 10, borderRadius: 5 },
  onlineTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  onlineDesc: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  statCard: {
    width: "47%",
    padding: 16,
    borderRadius: 16,
    gap: 6,
  },
  statValue: { fontSize: 24, color: "#fff", fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 12, color: "#ffffff90", fontFamily: "Inter_500Medium" },
  section: { gap: 12 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  sectionSub: { fontSize: 13, fontFamily: "Inter_400Regular" },
  emptyToday: {
    alignItems: "center",
    gap: 8,
    padding: 28,
    borderRadius: 18,
  },
  emptyTodayTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  emptyTodayDesc: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center" },
  todayCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 16,
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  timeSlot: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: "center",
    minWidth: 60,
  },
  timeSlotText: { fontSize: 12, fontFamily: "Inter_700Bold" },
  todayInfo: { flex: 1, gap: 2 },
  todayClientName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  todayServiceName: { fontSize: 12, fontFamily: "Inter_400Regular" },
  todayDuration: { fontSize: 11, fontFamily: "Inter_400Regular" },
  todayRight: { alignItems: "flex-end", gap: 6 },
  todayPrice: { fontSize: 14, fontFamily: "Inter_700Bold" },
  doneBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: "#10B98115",
    alignItems: "center",
    justifyContent: "center",
  },
  completedBadge: {
    backgroundColor: "#10B98115",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  completedText: { fontSize: 11, color: "#10B981", fontFamily: "Inter_600SemiBold" },
  tipCard: {
    flexDirection: "row",
    gap: 10,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "flex-start",
  },
  tipText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
  },
});
