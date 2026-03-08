import React, { useMemo, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Platform,
  Modal,
  ScrollView,
  TextInput,
  Share,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "@/src/context/ThemeContext";
import { useI18n } from "@/src/context/LanguageContext";
import { useBookings } from "@/src/context/BookingContext";
import { useAlert } from "@/src/context/AlertContext";
import { formatTime, getRelativeDate, getAvatarColor, formatFullDate } from "@/src/data/seed";
import { AppAvatar } from "@/components/AppAvatar";
import { BookingStatus } from "@/src/types";
import type { Booking } from "@/src/types";
import { PermissionGate } from "./_layout";

type FilterTab = "all" | BookingStatus;

export default function AdminBookingsScreen() {
  const insets = useSafeAreaInsets();
  const { colors: C } = useAppTheme();
  const { t } = useI18n();
  const { bookings, updateBookingStatus } = useBookings();
  const { showAlert } = useAlert();
  const [filter, setFilter] = useState<FilterTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{ bookingId: string; newStatus: BookingStatus } | null>(null);

  const stats = useMemo(() => {
    const total = bookings.length;
    const pending = bookings.filter((b) => b.status === "pending").length;
    const confirmed = bookings.filter((b) => b.status === "confirmed").length;
    const completed = bookings.filter((b) => b.status === "completed").length;
    const canceled = bookings.filter((b) => b.status === "canceled").length;
    return { total, pending, confirmed, completed, canceled };
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    let sorted = [...bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (filter !== "all") {
      sorted = sorted.filter((b) => b.status === filter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      sorted = sorted.filter(
        (b) =>
          b.clientName.toLowerCase().includes(q) ||
          b.barberName.toLowerCase().includes(q) ||
          b.serviceName.toLowerCase().includes(q)
      );
    }
    return sorted;
  }, [bookings, filter, searchQuery]);

  const filters: { key: FilterTab; label: string; count: number }[] = [
    { key: "all", label: t("All"), count: stats.total },
    { key: "pending", label: t("Pending"), count: stats.pending },
    { key: "confirmed", label: t("Confirmed"), count: stats.confirmed },
    { key: "completed", label: t("Completed"), count: stats.completed },
    { key: "canceled", label: t("Canceled"), count: stats.canceled },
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

  function getStatusIcon(status: string): keyof typeof Ionicons.glyphMap {
    switch (status) {
      case "pending": return "time-outline";
      case "confirmed": return "checkmark-circle-outline";
      case "completed": return "checkmark-done-outline";
      case "canceled": return "close-circle-outline";
      default: return "ellipse-outline";
    }
  }

  function isDestructiveAction(newStatus: BookingStatus) {
    return newStatus === "canceled";
  }

  const requestStatusChange = useCallback((bookingId: string, newStatus: BookingStatus) => {
    if (isDestructiveAction(newStatus)) {
      setConfirmAction({ bookingId, newStatus });
    } else {
      performStatusChange(bookingId, newStatus);
    }
  }, []);

  const performStatusChange = useCallback(async (bookingId: string, newStatus: BookingStatus) => {
    setIsUpdating(true);
    try {
      await updateBookingStatus(bookingId, newStatus);
      setSelectedBooking((prev) => (prev ? { ...prev, status: newStatus } : null));
    } catch (err) {
      showAlert({ title: t("Error"), message: t("Failed to update booking status. Please try again."), type: "error" });
    } finally {
      setIsUpdating(false);
    }
  }, [updateBookingStatus]);

  const confirmDestructiveAction = useCallback(() => {
    if (confirmAction) {
      performStatusChange(confirmAction.bookingId, confirmAction.newStatus);
      setConfirmAction(null);
    }
  }, [confirmAction, performStatusChange]);

  const handleExport = useCallback(() => {
    const dataToExport = filteredBookings;
    if (dataToExport.length === 0) {
      showAlert({ title: t("Export"), message: t("No bookings to export."), type: "warning" });
      return;
    }

    const csvHeader = "ID,Client,Barber,Service,Date,Time,Status,Price (MAD),Payment Method\n";
    const csvRows = dataToExport.map((b) =>
      `"${b.id}","${b.clientName}","${b.barberName}","${b.serviceName}","${b.date}","${b.time}","${b.status}",${b.totalPrice},"${b.paymentMethod || "N/A"}"`
    ).join("\n");
    const csvContent = csvHeader + csvRows;

    if (Platform.OS === "web") {
      try {
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", `bookings_export_${new Date().toISOString().split("T")[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } catch {
        showAlert({ title: t("Error"), message: t("Export failed."), type: "error" });
      }
    } else {
      Share.share({
        message: csvContent,
        title: `Bookings Export ${new Date().toISOString().split("T")[0]}`,
      }).catch(() => {});
    }
  }, [filteredBookings]);

  const statCards = [
    { label: t("Total"), value: stats.total, color: C.accent, icon: "calendar" as const },
    { label: t("Pending"), value: stats.pending, color: C.warning, icon: "time" as const },
    { label: t("Confirmed"), value: stats.confirmed, color: C.accent, icon: "checkmark-circle" as const },
    { label: t("Completed"), value: stats.completed, color: C.success, icon: "checkmark-done" as const },
    { label: t("Canceled"), value: stats.canceled, color: C.error, icon: "close-circle" as const },
  ];

  return (
    <PermissionGate permission="manage_bookings">
    <View
      style={[
        styles.container,
        {
          backgroundColor: C.background,
          paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16,
        },
      ]}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: C.text }]}>{t("Bookings")}</Text>
        <View style={styles.headerRight}>
          <Pressable
            onPress={handleExport}
            style={[styles.exportBtn, { backgroundColor: C.accent + "15" }]}
          >
            <Ionicons name="download-outline" size={16} color={C.accent} />
            <Text style={[styles.exportBtnText, { color: C.accent }]}>{t("Export")}</Text>
          </Pressable>
          <Text style={[styles.count, { color: C.textSecondary }]}>
            {filteredBookings.length} {t("bookings")}
          </Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.statsRow}
      >
        {statCards.map((s) => (
          <View key={s.label} style={[styles.statCard, { backgroundColor: C.surface }]}>
            <View style={[styles.statIconWrap, { backgroundColor: s.color + "15" }]}>
              <Ionicons name={s.icon} size={16} color={s.color} />
            </View>
            <Text style={[styles.statValue, { color: C.text }]}>{s.value}</Text>
            <Text style={[styles.statLabel, { color: C.textSecondary }]}>{s.label}</Text>
          </View>
        ))}
      </ScrollView>

      <View style={[styles.searchWrap, { backgroundColor: C.surface, borderColor: C.border }]}>
        <Ionicons name="search-outline" size={18} color={C.textTertiary} />
        <TextInput
          style={[styles.searchInput, { color: C.text }]}
          placeholder={t("Search by client, barber, or service...")}
          placeholderTextColor={C.textTertiary}
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoCorrect={false}
        />
        {searchQuery.length > 0 && (
          <Pressable onPress={() => setSearchQuery("")}>
            <Ionicons name="close-circle" size={18} color={C.textTertiary} />
          </Pressable>
        )}
      </View>

      <FlatList
        data={filters}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.key}
        contentContainerStyle={styles.filterRow}
        renderItem={({ item: f }) => (
          <Pressable
            onPress={() => setFilter(f.key)}
            style={[
              styles.filterChip,
              {
                backgroundColor: filter === f.key ? C.accent : C.surface,
                borderColor: filter === f.key ? C.accent : C.border,
              },
            ]}
          >
            <Text
              style={[
                styles.filterText,
                { color: filter === f.key ? "#fff" : C.textSecondary },
              ]}
            >
              {f.label} ({f.count})
            </Text>
          </Pressable>
        )}
      />

      <FlatList
        data={filteredBookings}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 100,
          gap: 10,
        }}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const statusColor = getStatusColor(item.status);
          return (
            <Pressable
              onPress={() => setSelectedBooking(item)}
              style={({ pressed }) => [
                styles.bookingCard,
                { backgroundColor: C.surface, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <View style={styles.bookingTop}>
                <AppAvatar
                  name={item.clientName}
                  avatarUri={item.clientAvatar}
                  size={38}
                  borderRadius={12}
                  backgroundColor={getAvatarColor(item.clientId)}
                  fontSize={14}
                />
                <View style={styles.bookingInfo}>
                  <Text style={[styles.bookingClient, { color: C.text }]} numberOfLines={1}>
                    {item.clientName}
                  </Text>
                  <Text style={[styles.bookingBarber, { color: C.textSecondary }]} numberOfLines={1}>
                    {t("with")} {item.barberName}
                  </Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: statusColor + "15" }]}>
                  <Text style={[styles.statusText, { color: statusColor }]}>
                    {t(item.status.charAt(0).toUpperCase() + item.status.slice(1))}
                  </Text>
                </View>
              </View>

              <View style={[styles.bookingDivider, { backgroundColor: C.borderLight }]} />

              <View style={styles.bookingBottom}>
                <View style={styles.bookingDetail}>
                  <Ionicons name="cut-outline" size={14} color={C.textTertiary} />
                  <Text style={[styles.bookingDetailText, { color: C.textSecondary }]}>
                    {item.serviceName}
                  </Text>
                </View>
                <View style={styles.bookingDetail}>
                  <Ionicons name="calendar-outline" size={14} color={C.textTertiary} />
                  <Text style={[styles.bookingDetailText, { color: C.textSecondary }]}>
                    {getRelativeDate(item.date)}
                  </Text>
                </View>
                <View style={styles.bookingDetail}>
                  <Ionicons name="time-outline" size={14} color={C.textTertiary} />
                  <Text style={[styles.bookingDetailText, { color: C.textSecondary }]}>
                    {formatTime(item.time)}
                  </Text>
                </View>
                <Text style={[styles.bookingPrice, { color: C.text }]}>{item.totalPrice} MAD</Text>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="calendar-outline" size={40} color={C.textTertiary} />
            <Text style={[styles.emptyText, { color: C.textSecondary }]}>{t("No bookings found")}</Text>
          </View>
        }
      />

      <Modal
        visible={!!selectedBooking}
        transparent
        animationType="fade"
        onRequestClose={() => !isUpdating && setSelectedBooking(null)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => !isUpdating && setSelectedBooking(null)}
          />
          {selectedBooking && (
            <View style={[styles.modalCard, { backgroundColor: C.surface, borderColor: C.border }]}>
              <View style={[styles.modalAccentBar, { backgroundColor: getStatusColor(selectedBooking.status) + "30" }]} />

              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: C.text }]}>{t("Booking Details")}</Text>
                <Pressable onPress={() => !isUpdating && setSelectedBooking(null)}>
                  <Ionicons name="close" size={22} color={C.textSecondary} />
                </Pressable>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} style={styles.modalScroll}>
                <View style={[styles.modalStatusRow, { backgroundColor: getStatusColor(selectedBooking.status) + "12" }]}>
                  <Ionicons name={getStatusIcon(selectedBooking.status)} size={20} color={getStatusColor(selectedBooking.status)} />
                  <Text style={[styles.modalStatusText, { color: getStatusColor(selectedBooking.status) }]}>
                    {t(selectedBooking.status.charAt(0).toUpperCase() + selectedBooking.status.slice(1))}
                  </Text>
                </View>

                <View style={styles.modalSection}>
                  <Text style={[styles.modalSectionTitle, { color: C.textTertiary }]}>{t("Client")}</Text>
                  <View style={styles.modalPersonRow}>
                    <AppAvatar
                      name={selectedBooking.clientName}
                      avatarUri={selectedBooking.clientAvatar}
                      size={36}
                      borderRadius={10}
                      backgroundColor={getAvatarColor(selectedBooking.clientId)}
                      fontSize={13}
                    />
                    <Text style={[styles.modalPersonName, { color: C.text }]}>{selectedBooking.clientName}</Text>
                  </View>
                </View>

                <View style={styles.modalSection}>
                  <Text style={[styles.modalSectionTitle, { color: C.textTertiary }]}>{t("Barber")}</Text>
                  <View style={styles.modalPersonRow}>
                    <AppAvatar
                      name={selectedBooking.barberName}
                      avatarUri={selectedBooking.barberAvatar}
                      size={36}
                      borderRadius={10}
                      backgroundColor={getAvatarColor(selectedBooking.barberId)}
                      fontSize={13}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.modalPersonName, { color: C.text }]}>{selectedBooking.barberName}</Text>
                      {selectedBooking.barberLocation ? (
                        <Text style={[styles.modalPersonSub, { color: C.textSecondary }]}>{selectedBooking.barberLocation}</Text>
                      ) : null}
                    </View>
                  </View>
                </View>

                <View style={[styles.modalDivider, { backgroundColor: C.borderLight }]} />

                <View style={styles.modalSection}>
                  <Text style={[styles.modalSectionTitle, { color: C.textTertiary }]}>{t("Service")}</Text>
                  <View style={styles.modalDetailRow}>
                    <Ionicons name="cut-outline" size={16} color={C.accent} />
                    <Text style={[styles.modalDetailValue, { color: C.text }]}>{selectedBooking.serviceName}</Text>
                  </View>
                </View>

                <View style={styles.modalSection}>
                  <Text style={[styles.modalSectionTitle, { color: C.textTertiary }]}>{t("Date & Time")}</Text>
                  <View style={styles.modalDetailRow}>
                    <Ionicons name="calendar-outline" size={16} color={C.accent} />
                    <Text style={[styles.modalDetailValue, { color: C.text }]}>{formatFullDate(selectedBooking.date)}</Text>
                  </View>
                  <View style={styles.modalDetailRow}>
                    <Ionicons name="time-outline" size={16} color={C.accent} />
                    <Text style={[styles.modalDetailValue, { color: C.text }]}>{formatTime(selectedBooking.time)}</Text>
                  </View>
                  <View style={styles.modalDetailRow}>
                    <Ionicons name="hourglass-outline" size={16} color={C.accent} />
                    <Text style={[styles.modalDetailValue, { color: C.text }]}>{selectedBooking.duration} {t("min")}</Text>
                  </View>
                </View>

                <View style={[styles.modalDivider, { backgroundColor: C.borderLight }]} />

                <View style={styles.modalSection}>
                  <Text style={[styles.modalSectionTitle, { color: C.textTertiary }]}>{t("Price")}</Text>
                  <Text style={[styles.modalPriceValue, { color: C.text }]}>{selectedBooking.totalPrice} MAD</Text>
                  {selectedBooking.paymentMethod && (
                    <View style={styles.modalDetailRow}>
                      <Ionicons name="card-outline" size={16} color={C.accent} />
                      <Text style={[styles.modalDetailValue, { color: C.textSecondary }]}>
                        {t(selectedBooking.paymentMethod === "cash" ? "Cash" : "Card")}
                        {selectedBooking.paymentCardLast4 ? ` •••• ${selectedBooking.paymentCardLast4}` : ""}
                      </Text>
                    </View>
                  )}
                </View>

                {selectedBooking.notes ? (
                  <View style={styles.modalSection}>
                    <Text style={[styles.modalSectionTitle, { color: C.textTertiary }]}>{t("Notes")}</Text>
                    <Text style={[styles.modalNotes, { color: C.textSecondary }]}>{selectedBooking.notes}</Text>
                  </View>
                ) : null}

                <View style={[styles.modalDivider, { backgroundColor: C.borderLight }]} />

                {(selectedBooking.status === "pending" || selectedBooking.status === "confirmed") && (
                  <View style={styles.modalActions}>
                    <Text style={[styles.modalSectionTitle, { color: C.textTertiary, marginBottom: 8 }]}>{t("Actions")}</Text>

                    {selectedBooking.status === "pending" && (
                      <Pressable
                        onPress={() => requestStatusChange(selectedBooking.id, "confirmed")}
                        disabled={isUpdating}
                        style={({ pressed }) => [
                          styles.actionBtn,
                          { backgroundColor: C.success + "15", borderColor: C.success + "40", opacity: pressed || isUpdating ? 0.7 : 1 },
                        ]}
                      >
                        <Ionicons name="checkmark-circle" size={18} color={C.success} />
                        <Text style={[styles.actionBtnText, { color: C.success }]}>{t("Confirm Booking")}</Text>
                      </Pressable>
                    )}

                    {(selectedBooking.status === "pending" || selectedBooking.status === "confirmed") && (
                      <Pressable
                        onPress={() => requestStatusChange(selectedBooking.id, "completed")}
                        disabled={isUpdating}
                        style={({ pressed }) => [
                          styles.actionBtn,
                          { backgroundColor: C.accent + "15", borderColor: C.accent + "40", opacity: pressed || isUpdating ? 0.7 : 1 },
                        ]}
                      >
                        <Ionicons name="checkmark-done" size={18} color={C.accent} />
                        <Text style={[styles.actionBtnText, { color: C.accent }]}>{t("Mark Complete")}</Text>
                      </Pressable>
                    )}

                    {(selectedBooking.status === "pending" || selectedBooking.status === "confirmed") && (
                      <Pressable
                        onPress={() => requestStatusChange(selectedBooking.id, "canceled")}
                        disabled={isUpdating}
                        style={({ pressed }) => [
                          styles.actionBtn,
                          { backgroundColor: C.error + "15", borderColor: C.error + "40", opacity: pressed || isUpdating ? 0.7 : 1 },
                        ]}
                      >
                        <Ionicons name="close-circle" size={18} color={C.error} />
                        <Text style={[styles.actionBtnText, { color: C.error }]}>{t("Cancel Booking")}</Text>
                      </Pressable>
                    )}
                  </View>
                )}

                {(selectedBooking.status === "completed" || selectedBooking.status === "canceled") && (
                  <View style={styles.modalActions}>
                    <View style={[styles.modalCompletedBanner, { backgroundColor: getStatusColor(selectedBooking.status) + "10" }]}>
                      <Ionicons name={getStatusIcon(selectedBooking.status)} size={18} color={getStatusColor(selectedBooking.status)} />
                      <Text style={[styles.modalCompletedText, { color: getStatusColor(selectedBooking.status) }]}>
                        {t("This booking is")} {t(selectedBooking.status.charAt(0).toUpperCase() + selectedBooking.status.slice(1)).toLowerCase()}
                      </Text>
                    </View>
                  </View>
                )}
              </ScrollView>
            </View>
          )}
        </View>
      </Modal>

      <Modal
        visible={!!confirmAction}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmAction(null)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setConfirmAction(null)} />
          <View style={[styles.confirmCard, { backgroundColor: C.surface, borderColor: C.border }]}>
            <View style={[styles.confirmIconWrap, { backgroundColor: C.error + "15" }]}>
              <Ionicons name="warning" size={32} color={C.error} />
            </View>
            <Text style={[styles.confirmTitle, { color: C.text }]}>{t("Cancel Booking?")}</Text>
            <Text style={[styles.confirmMessage, { color: C.textSecondary }]}>
              {t("This action cannot be undone. The booking will be permanently canceled and both the client and barber will be notified.")}
            </Text>
            <View style={styles.confirmActions}>
              <Pressable
                onPress={() => setConfirmAction(null)}
                style={[styles.confirmBtn, { backgroundColor: C.border + "40" }]}
              >
                <Text style={[styles.confirmBtnText, { color: C.text }]}>{t("Go Back")}</Text>
              </Pressable>
              <Pressable
                onPress={confirmDestructiveAction}
                style={[styles.confirmBtn, { backgroundColor: C.error }]}
              >
                <Ionicons name="close-circle" size={16} color="#fff" />
                <Text style={[styles.confirmBtnText, { color: "#fff" }]}>{t("Cancel Booking")}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
    </PermissionGate>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  exportBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  exportBtnText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  title: { fontSize: 26, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  count: { fontSize: 13, fontFamily: "Inter_400Regular" },
  statsRow: { gap: 10, paddingHorizontal: 20, marginBottom: 14 },
  statCard: {
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
    minWidth: 80,
    gap: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  statIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  statValue: { fontSize: 20, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 11, fontFamily: "Inter_500Medium" },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    marginBottom: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    padding: 0,
  },
  filterRow: { gap: 8, paddingHorizontal: 20, marginBottom: 16 },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  bookingCard: {
    padding: 14,
    borderRadius: 14,
    gap: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  bookingTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  bookingInfo: { flex: 1, gap: 2 },
  bookingClient: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  bookingBarber: { fontSize: 12, fontFamily: "Inter_400Regular" },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  bookingDivider: { height: 1 },
  bookingBottom: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 12 },
  bookingDetail: { flexDirection: "row", alignItems: "center", gap: 4 },
  bookingDetailText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  bookingPrice: { fontSize: 14, fontFamily: "Inter_700Bold", marginLeft: "auto" },
  empty: { alignItems: "center", paddingTop: 60, gap: 8 },
  emptyText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(10, 15, 22, 0.55)",
  },
  modalCard: {
    width: "100%",
    maxWidth: 440,
    maxHeight: "85%",
    borderRadius: 22,
    borderWidth: 1,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 30,
    elevation: 14,
  },
  modalAccentBar: {
    height: 5,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  modalScroll: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  modalStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    marginBottom: 16,
  },
  modalStatusText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  modalSection: {
    marginBottom: 14,
  },
  modalSectionTitle: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  modalPersonRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  modalPersonName: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  modalPersonSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 1,
  },
  modalDivider: {
    height: 1,
    marginVertical: 6,
  },
  modalDetailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  modalDetailValue: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  modalPriceValue: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
  },
  modalNotes: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
  },
  modalActions: {
    marginBottom: 20,
    gap: 8,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  actionBtnText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  modalCompletedBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
  },
  modalCompletedText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  confirmCard: {
    width: "100%",
    maxWidth: 380,
    borderRadius: 22,
    borderWidth: 1,
    padding: 24,
    alignItems: "center",
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 30,
    elevation: 14,
  },
  confirmIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  confirmTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
  },
  confirmMessage: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },
  confirmActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 8,
    width: "100%",
  },
  confirmBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
  },
  confirmBtnText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
});
