import React, { useMemo, useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, Platform, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useAppTheme } from "@/src/context/ThemeContext";
import { useI18n } from "@/src/context/LanguageContext";
import { useBookings } from "@/src/context/BookingContext";
import { useAuth } from "@/src/context/AuthContext";
import { MOCK_BARBERS, formatTime, getRelativeDate, getAvatarColor } from "@/src/data/seed";
import { AppAvatar } from "@/components/AppAvatar";
import { PermissionGate } from "./_layout";

interface ActivityLogEntry {
  id: string;
  action: string;
  target: string;
  timestamp: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}

interface SystemHealthData {
  serverStatus: "online" | "degraded" | "offline";
  apiResponseTime: number;
  storageUsed: number;
  storageTotal: number;
  uptime: string;
}

export default function AdminDashboard() {
  const insets = useSafeAreaInsets();
  const { colors: C } = useAppTheme();
  const { t } = useI18n();
  const { bookings } = useBookings();
  const { user } = useAuth();

  const today = new Date();
  const todayStr = today.toISOString().split("T")[0];
  const formattedDate = today.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const [systemHealth, setSystemHealth] = useState<SystemHealthData>({
    serverStatus: "online",
    apiResponseTime: 42,
    storageUsed: 2.4,
    storageTotal: 10,
    uptime: "99.9%",
  });

  useEffect(() => {
    const interval = setInterval(() => {
      setSystemHealth((prev) => ({
        ...prev,
        apiResponseTime: Math.floor(30 + Math.random() * 40),
      }));
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const activityLog = useMemo<ActivityLogEntry[]>(() => {
    const entries: ActivityLogEntry[] = [];
    const sortedBookings = [...bookings]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 15);

    for (const booking of sortedBookings) {
      if (booking.status === "confirmed") {
        entries.push({
          id: `confirm-${booking.id}`,
          action: t("Confirmed booking"),
          target: `${booking.clientName} → ${booking.barberName}`,
          timestamp: booking.createdAt,
          icon: "checkmark-circle",
          color: C.success,
        });
      } else if (booking.status === "canceled") {
        entries.push({
          id: `cancel-${booking.id}`,
          action: t("Canceled booking"),
          target: `${booking.clientName} → ${booking.barberName}`,
          timestamp: booking.createdAt,
          icon: "close-circle",
          color: C.error,
        });
      } else if (booking.status === "completed") {
        entries.push({
          id: `complete-${booking.id}`,
          action: t("Completed booking"),
          target: `${booking.clientName} → ${booking.barberName}`,
          timestamp: booking.createdAt,
          icon: "checkmark-done",
          color: C.accent,
        });
      } else if (booking.status === "pending") {
        entries.push({
          id: `new-${booking.id}`,
          action: t("New booking"),
          target: `${booking.clientName} → ${booking.barberName}`,
          timestamp: booking.createdAt,
          icon: "add-circle",
          color: C.warning,
        });
      }
    }

    return entries.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 8);
  }, [bookings, C, t]);

  const stats = useMemo(() => {
    const pending = bookings.filter((b) => b.status === "pending").length;
    const confirmed = bookings.filter((b) => b.status === "confirmed").length;
    const completed = bookings.filter((b) => b.status === "completed").length;
    const canceled = bookings.filter((b) => b.status === "canceled").length;
    const activeBookings = pending + confirmed;

    const completedBookings = bookings.filter((b) => b.status === "completed");
    const totalRevenue = completedBookings.reduce((sum, b) => sum + b.totalPrice, 0);

    const todayRevenue = completedBookings
      .filter((b) => b.date === todayStr)
      .reduce((sum, b) => sum + b.totalPrice, 0);

    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekAgoStr = weekAgo.toISOString().split("T")[0];
    const weekRevenue = completedBookings
      .filter((b) => b.date >= weekAgoStr)
      .reduce((sum, b) => sum + b.totalPrice, 0);

    const monthAgo = new Date();
    monthAgo.setDate(monthAgo.getDate() - 30);
    const monthAgoStr = monthAgo.toISOString().split("T")[0];
    const monthRevenue = completedBookings
      .filter((b) => b.date >= monthAgoStr)
      .reduce((sum, b) => sum + b.totalPrice, 0);

    const uniqueClients = new Set(bookings.map((b) => b.clientId));
    const totalUsers = uniqueClients.size + MOCK_BARBERS.length;

    return {
      totalUsers,
      totalBarbers: MOCK_BARBERS.length,
      activeBookings,
      totalRevenue,
      pending,
      confirmed,
      completed,
      canceled,
      todayRevenue,
      weekRevenue,
      monthRevenue,
    };
  }, [bookings, todayStr]);

  const topBarbers = useMemo(() => {
    return [...MOCK_BARBERS]
      .sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount)
      .slice(0, 4);
  }, []);

  const recentBookings = useMemo(
    () => [...bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5),
    [bookings]
  );

  const statCards = [
    { icon: "people-outline" as const, value: stats.totalUsers.toLocaleString(), label: t("Total Users"), color: C.accent, trend: "+12%" },
    { icon: "cut-outline" as const, value: String(stats.totalBarbers), label: t("Total Barbers"), color: C.success, trend: "+2" },
    { icon: "calendar-outline" as const, value: String(stats.activeBookings), label: t("Active Bookings"), color: C.warning, trend: "+5%" },
    { icon: "cash-outline" as const, value: `${stats.totalRevenue} MAD`, label: t("Revenue"), color: C.tint, trend: "+8%" },
  ];

  const chartData = [
    { label: t("Pending"), count: stats.pending, color: C.warning },
    { label: t("Confirmed"), count: stats.confirmed, color: C.accent },
    { label: t("Completed"), count: stats.completed, color: C.success },
    { label: t("Canceled"), count: stats.canceled, color: C.error },
  ];
  const maxChartVal = Math.max(...chartData.map((d) => d.count), 1);

  const quickActions = [
    { icon: "people" as const, label: t("View Users"), onPress: () => router.push("/(admin)/users") },
    { icon: "calendar" as const, label: t("Manage Bookings"), onPress: () => router.push("/(admin)/bookings") },
    { icon: "settings" as const, label: t("Settings"), onPress: () => router.push("/(admin)/settings") },
  ];

  function getStatusColor(status: string) {
    switch (status) {
      case "pending": return C.warning;
      case "confirmed": return C.accent;
      case "completed": return C.success;
      case "canceled": return C.error;
      default: return C.textSecondary;
    }
  }

  function getServerStatusColor(status: string) {
    switch (status) {
      case "online": return C.success;
      case "degraded": return C.warning;
      case "offline": return C.error;
      default: return C.textSecondary;
    }
  }

  function formatActivityTime(timestamp: string) {
    const diff = Date.now() - new Date(timestamp).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return t("Just now");
    if (mins < 60) return `${mins}m ${t("ago")}`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ${t("ago")}`;
    const days = Math.floor(hrs / 24);
    return `${days}d ${t("ago")}`;
  }

  const storagePercent = Math.round((systemHealth.storageUsed / systemHealth.storageTotal) * 100);

  return (
    <PermissionGate permission="view_analytics">
    <ScrollView
      style={[styles.container, { backgroundColor: C.background }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16,
          paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 100,
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.welcomeCard, { backgroundColor: C.accent }]}>
        <View style={styles.welcomeContent}>
          <Text style={styles.welcomeGreeting}>{t("Welcome back,")}</Text>
          <Text style={styles.welcomeName}>{user?.name || t("Admin")}</Text>
          <Text style={styles.welcomeDate}>{formattedDate}</Text>
        </View>
        <View style={styles.welcomeIconWrap}>
          <Ionicons name="shield-checkmark" size={48} color="rgba(255,255,255,0.3)" />
        </View>
      </View>

      <View style={styles.statsGrid}>
        {statCards.map((card) => (
          <View key={card.label} style={[styles.statCard, { backgroundColor: C.surface }]}>
            <View style={styles.statCardHeader}>
              <View style={[styles.statIconWrap, { backgroundColor: card.color + "15" }]}>
                <Ionicons name={card.icon} size={20} color={card.color} />
              </View>
              <View style={[styles.trendBadge, { backgroundColor: C.success + "15" }]}>
                <Ionicons name="trending-up" size={12} color={C.success} />
                <Text style={[styles.trendText, { color: C.success }]}>{card.trend}</Text>
              </View>
            </View>
            <Text style={[styles.statValue, { color: C.text }]}>{card.value}</Text>
            <Text style={[styles.statLabel, { color: C.textSecondary }]}>{card.label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: C.text }]}>{t("System Health")}</Text>
        <View style={[styles.healthCard, { backgroundColor: C.surface }]}>
          <View style={styles.healthRow}>
            <View style={styles.healthItem}>
              <View style={[styles.healthDot, { backgroundColor: getServerStatusColor(systemHealth.serverStatus) }]} />
              <View>
                <Text style={[styles.healthLabel, { color: C.textSecondary }]}>{t("Server")}</Text>
                <Text style={[styles.healthValue, { color: getServerStatusColor(systemHealth.serverStatus) }]}>
                  {t(systemHealth.serverStatus.charAt(0).toUpperCase() + systemHealth.serverStatus.slice(1))}
                </Text>
              </View>
            </View>
            <View style={[styles.healthDivider, { backgroundColor: C.border }]} />
            <View style={styles.healthItem}>
              <View style={[styles.healthIconWrap, { backgroundColor: C.accent + "15" }]}>
                <Ionicons name="speedometer-outline" size={16} color={C.accent} />
              </View>
              <View>
                <Text style={[styles.healthLabel, { color: C.textSecondary }]}>{t("API Response")}</Text>
                <Text style={[styles.healthValue, { color: systemHealth.apiResponseTime < 100 ? C.success : C.warning }]}>
                  {systemHealth.apiResponseTime}ms
                </Text>
              </View>
            </View>
          </View>

          <View style={[styles.healthSeparator, { backgroundColor: C.borderLight }]} />

          <View style={styles.healthRow}>
            <View style={styles.healthItem}>
              <View style={[styles.healthIconWrap, { backgroundColor: C.warning + "15" }]}>
                <Ionicons name="server-outline" size={16} color={C.warning} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.healthLabel, { color: C.textSecondary }]}>{t("Storage")}</Text>
                <View style={styles.storageBarRow}>
                  <View style={[styles.storageBarBg, { backgroundColor: C.border + "40" }]}>
                    <View style={[styles.storageBarFill, { backgroundColor: storagePercent > 80 ? C.error : C.accent, width: `${storagePercent}%` }]} />
                  </View>
                  <Text style={[styles.storageText, { color: C.text }]}>
                    {systemHealth.storageUsed}/{systemHealth.storageTotal} GB
                  </Text>
                </View>
              </View>
            </View>
            <View style={[styles.healthDivider, { backgroundColor: C.border }]} />
            <View style={styles.healthItem}>
              <View style={[styles.healthIconWrap, { backgroundColor: C.success + "15" }]}>
                <Ionicons name="time-outline" size={16} color={C.success} />
              </View>
              <View>
                <Text style={[styles.healthLabel, { color: C.textSecondary }]}>{t("Uptime")}</Text>
                <Text style={[styles.healthValue, { color: C.success }]}>{systemHealth.uptime}</Text>
              </View>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: C.text }]}>{t("Booking Distribution")}</Text>
        <View style={[styles.chartCard, { backgroundColor: C.surface }]}>
          {chartData.map((item) => (
            <View key={item.label} style={styles.chartRow}>
              <Text style={[styles.chartLabel, { color: C.textSecondary }]}>{item.label}</Text>
              <View style={[styles.chartBarBg, { backgroundColor: C.border + "40" }]}>
                <View
                  style={[
                    styles.chartBarFill,
                    {
                      backgroundColor: item.color,
                      width: `${Math.max((item.count / maxChartVal) * 100, 4)}%`,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.chartCount, { color: C.text }]}>{item.count}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: C.text }]}>{t("Revenue Summary")}</Text>
        <View style={[styles.revenueCard, { backgroundColor: C.surface }]}>
          <View style={styles.revenueRow}>
            <View style={styles.revenueItem}>
              <View style={[styles.revenueDot, { backgroundColor: C.accent }]} />
              <Text style={[styles.revenueLabel, { color: C.textSecondary }]}>{t("Today")}</Text>
              <Text style={[styles.revenueValue, { color: C.text }]}>{stats.todayRevenue} MAD</Text>
            </View>
            <View style={[styles.revenueDivider, { backgroundColor: C.border }]} />
            <View style={styles.revenueItem}>
              <View style={[styles.revenueDot, { backgroundColor: C.success }]} />
              <Text style={[styles.revenueLabel, { color: C.textSecondary }]}>{t("This Week")}</Text>
              <Text style={[styles.revenueValue, { color: C.text }]}>{stats.weekRevenue} MAD</Text>
            </View>
            <View style={[styles.revenueDivider, { backgroundColor: C.border }]} />
            <View style={styles.revenueItem}>
              <View style={[styles.revenueDot, { backgroundColor: C.warning }]} />
              <Text style={[styles.revenueLabel, { color: C.textSecondary }]}>{t("This Month")}</Text>
              <Text style={[styles.revenueValue, { color: C.text }]}>{stats.monthRevenue} MAD</Text>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: C.text }]}>{t("Top Barbers")}</Text>
        <View style={{ gap: 10 }}>
          {topBarbers.map((barber, idx) => (
            <View key={barber.id} style={[styles.topBarberCard, { backgroundColor: C.surface }]}>
              <View style={[styles.rankBadge, { backgroundColor: idx === 0 ? "#F59E0B" : idx === 1 ? "#9CA3AF" : idx === 2 ? "#CD7F32" : C.border }]}>
                <Text style={styles.rankText}>{idx + 1}</Text>
              </View>
              <AppAvatar
                name={barber.name}
                avatarUri={barber.avatar}
                size={42}
                borderRadius={14}
                backgroundColor={getAvatarColor(barber.id)}
                fontSize={14}
              />
              <View style={styles.topBarberInfo}>
                <Text style={[styles.topBarberName, { color: C.text }]} numberOfLines={1}>{barber.name}</Text>
                <Text style={[styles.topBarberMeta, { color: C.textSecondary }]} numberOfLines={1}>
                  {barber.location}
                </Text>
              </View>
              <View style={styles.topBarberStats}>
                <View style={styles.topBarberStatRow}>
                  <Ionicons name="star" size={13} color={C.star} />
                  <Text style={[styles.topBarberStatText, { color: C.text }]}>{barber.rating}</Text>
                </View>
                <Text style={[styles.topBarberReviews, { color: C.textTertiary }]}>
                  {barber.reviewCount} {t("reviews")}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: C.text }]}>{t("Quick Actions")}</Text>
        <View style={styles.quickActionsRow}>
          {quickActions.map((action) => (
            <Pressable
              key={action.label}
              style={[styles.quickActionBtn, { backgroundColor: C.surface, borderColor: C.border }]}
              onPress={action.onPress}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: C.accent + "15" }]}>
                <Ionicons name={action.icon} size={20} color={C.accent} />
              </View>
              <Text style={[styles.quickActionLabel, { color: C.text }]} numberOfLines={1}>{action.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: C.text }]}>{t("Activity Log")}</Text>
        {activityLog.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: C.surface }]}>
            <Feather name="activity" size={32} color={C.textTertiary} />
            <Text style={[styles.emptyText, { color: C.textSecondary }]}>{t("No recent activity")}</Text>
          </View>
        ) : (
          <View style={[styles.activityLogCard, { backgroundColor: C.surface }]}>
            {activityLog.map((entry, idx) => (
              <View key={entry.id}>
                <View style={styles.activityLogRow}>
                  <View style={[styles.activityLogIconWrap, { backgroundColor: entry.color + "15" }]}>
                    <Ionicons name={entry.icon} size={16} color={entry.color} />
                  </View>
                  <View style={styles.activityLogInfo}>
                    <Text style={[styles.activityLogAction, { color: C.text }]}>{entry.action}</Text>
                    <Text style={[styles.activityLogTarget, { color: C.textSecondary }]} numberOfLines={1}>{entry.target}</Text>
                  </View>
                  <Text style={[styles.activityLogTime, { color: C.textTertiary }]}>{formatActivityTime(entry.timestamp)}</Text>
                </View>
                {idx < activityLog.length - 1 && (
                  <View style={[styles.activityLogDivider, { backgroundColor: C.borderLight }]} />
                )}
              </View>
            ))}
          </View>
        )}
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: C.text }]}>{t("Recent Activity")}</Text>
        {recentBookings.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: C.surface }]}>
            <Feather name="inbox" size={32} color={C.textTertiary} />
            <Text style={[styles.emptyText, { color: C.textSecondary }]}>{t("No recent bookings")}</Text>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {recentBookings.map((booking) => (
              <View key={booking.id} style={[styles.activityCard, { backgroundColor: C.surface }]}>
                <AppAvatar
                  name={booking.clientName}
                  avatarUri={booking.clientAvatar}
                  size={40}
                  borderRadius={12}
                  backgroundColor={getAvatarColor(booking.clientId)}
                  fontSize={14}
                />
                <View style={styles.activityInfo}>
                  <Text style={[styles.activityName, { color: C.text }]} numberOfLines={1}>
                    {booking.clientName}
                  </Text>
                  <Text style={[styles.activityDetail, { color: C.textSecondary }]} numberOfLines={1}>
                    {booking.serviceName} · {booking.barberName}
                  </Text>
                  <Text style={[styles.activityDate, { color: C.textTertiary }]}>
                    {getRelativeDate(booking.date)} · {formatTime(booking.time)}
                  </Text>
                </View>
                <View style={styles.activityRight}>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(booking.status) + "15" }]}>
                    <Text style={[styles.statusText, { color: getStatusColor(booking.status) }]}>
                      {t(booking.status.charAt(0).toUpperCase() + booking.status.slice(1))}
                    </Text>
                  </View>
                  <Text style={[styles.activityPrice, { color: C.text }]}>{booking.totalPrice} MAD</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
    </PermissionGate>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 20 },
  welcomeCard: {
    borderRadius: 20,
    padding: 24,
    flexDirection: "row",
    alignItems: "center",
    overflow: "hidden",
  },
  welcomeContent: { flex: 1, gap: 4 },
  welcomeGreeting: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.8)" },
  welcomeName: { fontSize: 24, fontFamily: "Inter_700Bold", color: "#fff" },
  welcomeDate: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.7)", marginTop: 4 },
  welcomeIconWrap: { marginLeft: 12 },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  statCard: {
    width: "47%" as any,
    flexGrow: 1,
    padding: 16,
    borderRadius: 16,
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  statCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  statIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  trendBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  trendText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  statValue: { fontSize: 22, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 12, fontFamily: "Inter_500Medium" },
  section: { gap: 12 },
  sectionTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  healthCard: {
    padding: 16,
    borderRadius: 16,
    gap: 0,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  healthRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  healthItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  healthDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  healthIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  healthDivider: {
    width: 1,
    height: 36,
    marginHorizontal: 4,
  },
  healthSeparator: {
    height: 1,
    marginVertical: 12,
  },
  healthLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
  healthValue: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
  },
  storageBarRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  storageBarBg: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  storageBarFill: {
    height: "100%",
    borderRadius: 3,
  },
  storageText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
  chartCard: {
    padding: 16,
    borderRadius: 16,
    gap: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  chartRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  chartLabel: {
    width: 80,
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    textAlign: "right",
  },
  chartBarBg: {
    flex: 1,
    height: 22,
    borderRadius: 6,
    overflow: "hidden",
  },
  chartBarFill: {
    height: "100%",
    borderRadius: 6,
  },
  chartCount: {
    width: 30,
    fontSize: 13,
    fontFamily: "Inter_700Bold",
    textAlign: "right",
  },
  revenueCard: {
    padding: 20,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  revenueRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  revenueItem: {
    flex: 1,
    alignItems: "center",
    gap: 6,
  },
  revenueDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  revenueLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
  revenueValue: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
  revenueDivider: {
    width: 1,
    height: 40,
    marginHorizontal: 4,
  },
  topBarberCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  rankBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  rankText: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  topBarberInfo: { flex: 1, gap: 2 },
  topBarberName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  topBarberMeta: { fontSize: 12, fontFamily: "Inter_400Regular" },
  topBarberStats: { alignItems: "flex-end", gap: 2 },
  topBarberStatRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  topBarberStatText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  topBarberReviews: { fontSize: 10, fontFamily: "Inter_400Regular" },
  quickActionsRow: {
    flexDirection: "row",
    gap: 12,
  },
  quickActionBtn: {
    flex: 1,
    alignItems: "center",
    gap: 8,
    paddingVertical: 16,
    paddingHorizontal: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  quickActionIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  quickActionLabel: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    textAlign: "center",
  },
  activityLogCard: {
    borderRadius: 16,
    padding: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  activityLogRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
  },
  activityLogIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  activityLogInfo: {
    flex: 1,
    gap: 1,
  },
  activityLogAction: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  activityLogTarget: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  activityLogTime: {
    fontSize: 10,
    fontFamily: "Inter_400Regular",
  },
  activityLogDivider: {
    height: 1,
    marginLeft: 42,
  },
  emptyCard: {
    padding: 32,
    borderRadius: 16,
    alignItems: "center",
    gap: 8,
  },
  emptyText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  activityCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  activityInfo: { flex: 1, gap: 2 },
  activityName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  activityDetail: { fontSize: 12, fontFamily: "Inter_400Regular" },
  activityDate: { fontSize: 11, fontFamily: "Inter_400Regular" },
  activityRight: { alignItems: "flex-end", gap: 4 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  statusText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  activityPrice: { fontSize: 13, fontFamily: "Inter_700Bold" },
});
