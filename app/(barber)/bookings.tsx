import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/src/context/AuthContext";
import { useBookings } from "@/src/context/BookingContext";
import { Booking, BookingStatus } from "@/src/types";
import { getRelativeDate, formatTime, getAvatarColor } from "@/src/data/seed";
import Colors from "@/constants/colors";
import * as Haptics from "expo-haptics";
import { AppAvatar } from "@/components/AppAvatar";
import { ActionConfirmModal } from "@/components/ActionConfirmModal";
import { useI18n } from "@/src/context/LanguageContext";
import { useAppTheme } from "@/src/context/ThemeContext";
import { useAlert } from "@/src/context/AlertContext";

const TABS = ["All", "Upcoming", "Completed", "Canceled"];

const STATUS_CONFIG: Record<BookingStatus, { label: string; color: string; bg: string }> = {
  pending: { label: "Pending", color: "#F59E0B", bg: "#F59E0B15" },
  confirmed: { label: "Confirmed", color: "#10B981", bg: "#10B98115" },
  completed: { label: "Completed", color: "#6B7280", bg: "#6B728015" },
  canceled: { label: "Canceled", color: "#EF4444", bg: "#EF444415" },
};

type BookingActionType = "accept" | "complete" | "cancel";

export default function BarberBookingsScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { getBarberBookings, updateBookingStatus, cancelBooking } = useBookings();
  const { colors: C } = useAppTheme();
  const { t } = useI18n();
  const { showAlert } = useAlert();
  const [activeTab, setActiveTab] = useState(0);
  const [pendingAction, setPendingAction] = useState<{
    booking: Booking;
    type: BookingActionType;
  } | null>(null);
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);

  const allBookings = user ? getBarberBookings(user.id) : [];

  const getFilteredBookings = () => {
    switch (activeTab) {
      case 1: return allBookings.filter((b) => b.status === "confirmed" || b.status === "pending");
      case 2: return allBookings.filter((b) => b.status === "completed");
      case 3: return allBookings.filter((b) => b.status === "canceled");
      default: return allBookings.sort((a, b) => b.date.localeCompare(a.date));
    }
  };

  const data = getFilteredBookings();

  async function runBookingAction(
    action: () => Promise<void>,
    hapticStyle: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light
  ) {
    try {
      await Haptics.impactAsync(hapticStyle);
    } catch {
    }
    await action();
  }

  function handleAccept(booking: Booking) {
    setPendingAction({ booking, type: "accept" });
  }

  function handleComplete(booking: Booking) {
    setPendingAction({ booking, type: "complete" });
  }

  function handleCancel(booking: Booking) {
    setPendingAction({ booking, type: "cancel" });
  }

  async function handleConfirmPendingAction() {
    if (!pendingAction) return;

    const hapticStyle =
      pendingAction.type === "cancel"
        ? Haptics.ImpactFeedbackStyle.Medium
        : Haptics.ImpactFeedbackStyle.Light;

    setIsSubmittingAction(true);
    try {
      await runBookingAction(async () => {
        switch (pendingAction.type) {
          case "accept":
            await updateBookingStatus(pendingAction.booking.id, "confirmed");
            return;
          case "complete":
            await updateBookingStatus(pendingAction.booking.id, "completed");
            return;
          case "cancel":
            await cancelBooking(pendingAction.booking.id);
            return;
          default:
            return;
        }
      }, hapticStyle);
      setPendingAction(null);
    } catch {
      showAlert({ title: t("Something went wrong"), message: t("Could not update booking. Please try again."), type: "error" });
    } finally {
      setIsSubmittingAction(false);
    }
  }

  const pendingActionConfig = pendingAction
    ? pendingAction.type === "accept"
      ? {
          title: t("Accept booking?"),
          message: t("This will confirm the appointment and start live tracking."),
          confirmLabel: t("Confirm"),
          cancelLabel: t("Keep It"),
          icon: "check-circle" as const,
          tone: "primary" as const,
        }
      : pendingAction.type === "complete"
        ? {
            title: t("Mark as Complete?"),
            message: t("This will mark the appointment as completed."),
            confirmLabel: t("Complete"),
            cancelLabel: t("Keep It"),
            icon: "check" as const,
            tone: "success" as const,
          }
        : {
            title: t("Cancel Booking"),
            message: t("Cancel your {serviceName} with {clientName}?", {
              serviceName: t(pendingAction.booking.serviceName),
              clientName: pendingAction.booking.clientName,
            }),
            confirmLabel: t("Cancel Booking"),
            cancelLabel: t("Keep It"),
            icon: "x-circle" as const,
            tone: "danger" as const,
          }
    : null;

  return (
    <View style={[styles.container, { backgroundColor: C.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16,
            backgroundColor: C.background,
          },
        ]}
      >
        <Text style={[styles.headerTitle, { color: C.text }]}>{t("Appointments")}</Text>
        <Text style={[styles.headerCount, { color: C.textSecondary }]}>
          {t("{count} total", { count: allBookings.length })}
        </Text>

        <View style={styles.tabsRow}>
          {TABS.map((tab, i) => (
            <Pressable
              key={tab}
              onPress={() => setActiveTab(i)}
              style={[
                styles.tab,
                { borderBottomColor: activeTab === i ? C.accent : "transparent" },
              ]}
            >
              <Text style={[styles.tabText, { color: activeTab === i ? C.accent : C.textSecondary }]}>
                {t(tab)}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 80 },
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Feather name="calendar" size={40} color={C.textTertiary} />
            <Text style={[styles.emptyTitle, { color: C.text }]}>{t("No appointments")}</Text>
            <Text style={[styles.emptyDesc, { color: C.textSecondary }]}>
              {t("Bookings will appear here once clients book with you")}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <BarberBookingCard
            booking={item}
            onAccept={() => handleAccept(item)}
            onComplete={() => handleComplete(item)}
            onCancel={() => handleCancel(item)}
            C={C}
          />
        )}
      />

      <ActionConfirmModal
        visible={Boolean(pendingAction && pendingActionConfig)}
        title={pendingActionConfig?.title ?? ""}
        message={pendingActionConfig?.message ?? ""}
        confirmLabel={pendingActionConfig?.confirmLabel ?? ""}
        cancelLabel={pendingActionConfig?.cancelLabel ?? ""}
        icon={pendingActionConfig?.icon}
        tone={pendingActionConfig?.tone}
        isSubmitting={isSubmittingAction}
        onCancel={() => {
          if (!isSubmittingAction) {
            setPendingAction(null);
          }
        }}
        onConfirm={handleConfirmPendingAction}
        C={C}
      />
    </View>
  );
}

function BarberBookingCard({
  booking,
  onAccept,
  onComplete,
  onCancel,
  C,
}: {
  booking: Booking;
  onAccept: () => void;
  onComplete: () => void;
  onCancel: () => void;
  C: (typeof Colors)["light"];
}) {
  const { t } = useI18n();
  const statusCfg = STATUS_CONFIG[booking.status];
  const isUpcoming = booking.status === "confirmed" || booking.status === "pending";
  const paymentMethod = booking.paymentMethod ?? "cash";
  const paymentStatus = booking.paymentStatus ?? (paymentMethod === "card" ? "paid" : "pending");
  const paymentTone =
    paymentStatus === "paid"
      ? { bg: "#10B98118", color: "#10B981", label: t("Paid") }
      : paymentStatus === "failed"
        ? { bg: "#EF444418", color: "#EF4444", label: t("Failed") }
        : { bg: "#F59E0B18", color: "#F59E0B", label: t("Pending") };
  const paymentLabel =
    paymentMethod === "card"
      ? booking.paymentCardLast4
        ? `${t("Card")} •••• ${booking.paymentCardLast4}`
        : t("Card")
      : t("Cash on Arrival");

  return (
    <View style={[styles.card, { backgroundColor: C.surface }]}>
      <View style={styles.cardHeader}>
        <AppAvatar
          name={booking.clientName}
          avatarUri={booking.clientAvatar}
          size={44}
          borderRadius={13}
          backgroundColor={getAvatarColor(booking.clientId)}
          fontSize={15}
        />

        <View style={styles.cardInfo}>
          <Text style={[styles.clientName, { color: C.cardTitle }]}>{booking.clientName}</Text>
          <Text style={[styles.serviceName, { color: C.cardSubtitle }]}>{t(booking.serviceName)}</Text>
        </View>

        <View style={[styles.statusBadge, { backgroundColor: statusCfg.bg }]}>
          <Text style={[styles.statusText, { color: statusCfg.color }]}>{t(statusCfg.label)}</Text>
        </View>
      </View>

      <View style={[styles.divider, { backgroundColor: C.borderLight }]} />

      <View style={styles.details}>
        <View style={styles.detailItem}>
          <Ionicons name="calendar-outline" size={13} color={C.textTertiary} />
          <Text style={[styles.detailText, { color: C.cardMeta }]}>{getRelativeDate(booking.date)}</Text>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="time-outline" size={13} color={C.textTertiary} />
          <Text style={[styles.detailText, { color: C.cardMeta }]}>{formatTime(booking.time)}</Text>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="cash-outline" size={13} color={C.textTertiary} />
          <Text style={[styles.detailText, { color: C.cardPrice }]}>{booking.totalPrice} MAD</Text>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="card-outline" size={13} color={C.textTertiary} />
          <Text style={[styles.detailText, { color: C.cardMeta }]}>
            {t("Payment")}: {paymentLabel}
          </Text>
          <View style={[styles.paymentBadge, { backgroundColor: paymentTone.bg }]}>
            <Text style={[styles.paymentBadgeText, { color: paymentTone.color }]}>
              {paymentTone.label}
            </Text>
          </View>
        </View>
      </View>

      {isUpcoming && (
        <View style={styles.actions}>
          <Pressable
            onPress={onCancel}
            style={({ pressed }) => [styles.cancelBtn, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Text style={styles.cancelText}>{t("Cancel")}</Text>
          </Pressable>
          {booking.status === "pending" ? (
            <Pressable
              onPress={onAccept}
              style={({ pressed }) => [styles.acceptBtn, { opacity: pressed ? 0.8 : 1 }]}
            >
              <Feather name="check-circle" size={14} color="#fff" />
              <Text style={styles.completeText}>{t("Confirm")}</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={onComplete}
              style={({ pressed }) => [styles.completeBtn, { opacity: pressed ? 0.8 : 1 }]}
            >
              <Feather name="check" size={14} color="#fff" />
              <Text style={styles.completeText}>{t("Complete")}</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, gap: 4 },
  headerTitle: { fontSize: 26, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  headerCount: { fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 8 },
  tabsRow: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#E5E7EB" },
  tab: { paddingVertical: 10, paddingHorizontal: 14, borderBottomWidth: 2 },
  tabText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  list: { paddingHorizontal: 20, paddingTop: 14, gap: 12 },
  emptyState: { alignItems: "center", gap: 10, paddingTop: 60 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  emptyDesc: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", paddingHorizontal: 32 },
  card: {
    borderRadius: 18,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16 },
  cardInfo: { flex: 1 },
  clientName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  serviceName: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  divider: { height: 1, marginHorizontal: 16 },
  details: { flexDirection: "row", padding: 14, gap: 16, flexWrap: "wrap" },
  detailItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  detailText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  paymentBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  paymentBadgeText: { fontSize: 10, fontFamily: "Inter_700Bold" },
  actions: { flexDirection: "row", gap: 10, paddingHorizontal: 14, paddingBottom: 14 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#EF4444",
    alignItems: "center",
  },
  cancelText: { fontSize: 13, color: "#EF4444", fontFamily: "Inter_500Medium" },
  completeBtn: {
    flex: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "#10B981",
  },
  acceptBtn: {
    flex: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "#2563EB",
  },
  completeText: { fontSize: 13, color: "#fff", fontFamily: "Inter_600SemiBold" },
});
