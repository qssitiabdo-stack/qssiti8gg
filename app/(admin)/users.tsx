import React, { useMemo, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  Platform,
  Modal,
  ScrollView,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "@/src/context/ThemeContext";
import { useI18n } from "@/src/context/LanguageContext";
import { MOCK_BARBERS, getAvatarColor } from "@/src/data/seed";
import { AppAvatar } from "@/components/AppAvatar";
import { PermissionGate, useAdminPermission } from "./_layout";

interface MockUser {
  id: string;
  name: string;
  email: string;
  role: "client" | "barber";
  isOnline: boolean;
  avatar?: string;
  phone: string;
  city: string;
  joinDate: string;
  totalBookings: number;
  status: "active" | "banned";
  banReason?: string;
  banDuration?: string;
  banExpiresAt?: string;
  bannedAt?: string;
}

const MOCK_CLIENTS: MockUser[] = [
  { id: "client-1", name: "Mehdi Bouaziz", email: "mehdi.b@gmail.com", role: "client", isOnline: true, phone: "+212 6 12 34 56 78", city: "Casablanca", joinDate: "2024-09-15", totalBookings: 14, status: "active" },
  { id: "client-2", name: "Amine Rachidi", email: "amine.r@gmail.com", role: "client", isOnline: false, phone: "+212 6 23 45 67 89", city: "Rabat", joinDate: "2024-10-02", totalBookings: 8, status: "active" },
  { id: "client-3", name: "Karim Tazi", email: "karim.t@gmail.com", role: "client", isOnline: true, phone: "+212 6 34 56 78 90", city: "Marrakech", joinDate: "2024-11-20", totalBookings: 22, status: "active" },
  { id: "client-4", name: "Omar Naji", email: "omar.n@gmail.com", role: "client", isOnline: false, phone: "+212 6 45 67 89 01", city: "Fès", joinDate: "2024-08-10", totalBookings: 5, status: "active" },
  { id: "client-5", name: "Saad Lemrani", email: "saad.l@gmail.com", role: "client", isOnline: true, phone: "+212 6 56 78 90 12", city: "Tangier", joinDate: "2025-01-05", totalBookings: 3, status: "active" },
  { id: "client-6", name: "Yassine Kabbaj", email: "yassine.k@gmail.com", role: "client", isOnline: false, phone: "+212 6 67 89 01 23", city: "Casablanca", joinDate: "2024-07-22", totalBookings: 18, status: "active" },
  { id: "client-7", name: "Tariq Moussaoui", email: "tariq.m@gmail.com", role: "client", isOnline: true, phone: "+212 6 78 90 12 34", city: "Agadir", joinDate: "2024-12-01", totalBookings: 10, status: "active" },
  { id: "client-8", name: "Nabil Idrissi", email: "nabil.i@gmail.com", role: "client", isOnline: false, phone: "+212 6 89 01 23 45", city: "Oujda", joinDate: "2025-02-14", totalBookings: 1, status: "active" },
  { id: "client-9", name: "Hamza El Fassi", email: "hamza.ef@gmail.com", role: "client", isOnline: true, phone: "+212 6 90 12 34 56", city: "Meknès", joinDate: "2024-06-30", totalBookings: 26, status: "active" },
  { id: "client-10", name: "Adil Bennani", email: "adil.b@gmail.com", role: "client", isOnline: false, phone: "+212 6 01 23 45 67", city: "Rabat", joinDate: "2024-11-11", totalBookings: 0, status: "banned", banReason: "Repeated no-shows and inappropriate behavior", banDuration: "30 Days", banExpiresAt: new Date(Date.now() + 15 * 24 * 3600_000).toISOString() },
  { id: "client-11", name: "Zakaria Amrani", email: "zakaria.a@gmail.com", role: "client", isOnline: false, phone: "+212 6 11 22 33 44", city: "Kenitra", joinDate: "2025-01-20", totalBookings: 7, status: "active" },
  { id: "client-12", name: "Reda Lahlou", email: "reda.l@gmail.com", role: "client", isOnline: true, phone: "+212 6 22 33 44 55", city: "Marrakech", joinDate: "2024-10-18", totalBookings: 12, status: "active" },
];

const BARBER_CITIES: Record<string, string> = {
  "barber-1": "Marrakech",
  "barber-2": "Rabat",
  "barber-3": "Fès",
  "barber-4": "Casablanca",
  "barber-5": "Casablanca",
};

const ALL_USERS: MockUser[] = [
  ...MOCK_BARBERS.map((b) => ({
    id: b.id,
    name: b.name,
    email: `${b.name.toLowerCase().replace(/\s+/g, ".")}@halaq.ma`,
    role: "barber" as const,
    isOnline: b.isOnline,
    avatar: b.avatar,
    phone: `+212 6 ${(b.id.charCodeAt(b.id.length - 1) * 13 % 90 + 10)} ${(b.id.charCodeAt(0) * 17 % 90 + 10)} ${(b.id.charCodeAt(1) * 23 % 90 + 10)} ${(b.id.charCodeAt(2) * 31 % 90 + 10)}`,
    city: BARBER_CITIES[b.id] || b.city,
    joinDate: "2024-05-01",
    totalBookings: b.completedCuts,
    status: "active" as const,
  })),
  ...MOCK_CLIENTS,
];

type FilterTab = "all" | "clients" | "barbers";
type SortOption = "name" | "date" | "activity";

const BAN_DURATIONS = [
  { key: "24h", label: "24 Hours", hours: 24 },
  { key: "3d", label: "3 Days", hours: 72 },
  { key: "7d", label: "7 Days", hours: 168 },
  { key: "30d", label: "30 Days", hours: 720 },
  { key: "permanent", label: "Permanent", hours: 0 },
];

export default function AdminUsersScreen() {
  const insets = useSafeAreaInsets();
  const { colors: C } = useAppTheme();
  const { t } = useI18n();
  const { hasPermission } = useAdminPermission();
  const canManageBarbers = hasPermission("manage_barbers");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterTab>("all");
  const [sortBy, setSortBy] = useState<SortOption>("name");
  const [selectedUser, setSelectedUser] = useState<MockUser | null>(null);
  const [users, setUsers] = useState<MockUser[]>(ALL_USERS);
  const [bulkMode, setBulkMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBulkConfirm, setShowBulkConfirm] = useState(false);
  const [showBanModal, setShowBanModal] = useState(false);
  const [banTargetId, setBanTargetId] = useState<string | null>(null);
  const [banReason, setBanReason] = useState("");
  const [banDurationKey, setBanDurationKey] = useState("7d");

  const totalClients = useMemo(() => users.filter((u) => u.role === "client").length, [users]);
  const totalBarbers = useMemo(() => users.filter((u) => u.role === "barber").length, [users]);
  const onlineUsers = useMemo(() => users.filter((u) => u.isOnline).length, [users]);

  const filteredUsers = useMemo(() => {
    let result = [...users];
    if (!canManageBarbers) result = result.filter((u) => u.role !== "barber");
    if (filter === "clients") result = result.filter((u) => u.role === "client");
    if (filter === "barbers") result = result.filter((u) => u.role === "barber");
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
      );
    }
    if (sortBy === "name") result.sort((a, b) => a.name.localeCompare(b.name));
    else if (sortBy === "date") result.sort((a, b) => b.joinDate.localeCompare(a.joinDate));
    else if (sortBy === "activity") result.sort((a, b) => b.totalBookings - a.totalBookings);
    return result;
  }, [filter, search, sortBy, users, canManageBarbers]);

  const filters: { key: FilterTab; label: string }[] = canManageBarbers
    ? [
        { key: "all", label: t("All") },
        { key: "clients", label: t("Clients") },
        { key: "barbers", label: t("Barbers") },
      ]
    : [
        { key: "all", label: t("All") },
        { key: "clients", label: t("Clients") },
      ];

  const sortOptions: { key: SortOption; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { key: "name", label: t("Name"), icon: "text-outline" },
    { key: "date", label: t("Joined"), icon: "calendar-outline" },
    { key: "activity", label: t("Activity"), icon: "trending-up-outline" },
  ];

  const openBanModal = useCallback((userId: string) => {
    setBanTargetId(userId);
    setBanReason("");
    setBanDurationKey("7d");
    setShowBanModal(true);
  }, []);

  const confirmBanUser = useCallback(() => {
    if (!banTargetId || !banReason.trim()) return;
    const dur = BAN_DURATIONS.find((d) => d.key === banDurationKey);
    const expiresAt = dur && dur.hours > 0
      ? new Date(Date.now() + dur.hours * 3600_000).toISOString()
      : undefined;
    setUsers((prev) =>
      prev.map((u) =>
        u.id === banTargetId
          ? { ...u, status: "banned" as const, banReason: banReason.trim(), banDuration: dur?.label || "Permanent", banExpiresAt: expiresAt }
          : u
      )
    );
    setSelectedUser((prev) =>
      prev && prev.id === banTargetId
        ? { ...prev, status: "banned" as const, banReason: banReason.trim(), banDuration: dur?.label || "Permanent", banExpiresAt: expiresAt }
        : prev
    );
    setShowBanModal(false);
    setBanTargetId(null);
  }, [banTargetId, banReason, banDurationKey]);

  const unbanUser = useCallback((userId: string) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? { ...u, status: "active" as const, banReason: undefined, banDuration: undefined, banExpiresAt: undefined }
          : u
      )
    );
    setSelectedUser((prev) =>
      prev && prev.id === userId
        ? { ...prev, status: "active" as const, banReason: undefined, banDuration: undefined, banExpiresAt: undefined }
        : prev
    );
  }, []);

  const toggleSelectUser = useCallback((userId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) {
        next.delete(userId);
      } else {
        next.add(userId);
      }
      return next;
    });
  }, []);

  const selectAll = useCallback(() => {
    const activeIds = filteredUsers.filter((u) => u.status === "active").map((u) => u.id);
    setSelectedIds(new Set(activeIds));
  }, [filteredUsers]);

  const deselectAll = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  const handleBulkBan = useCallback(() => {
    if (selectedIds.size === 0) return;
    setShowBulkConfirm(true);
  }, [selectedIds]);

  const confirmBulkBan = useCallback(() => {
    const now = new Date().toISOString();
    setUsers((prev) =>
      prev.map((u) =>
        selectedIds.has(u.id)
          ? { ...u, status: "banned" as const, banReason: "Bulk ban action by admin", banDuration: "Permanent", banExpiresAt: undefined, bannedAt: now }
          : u
      )
    );
    setSelectedIds(new Set());
    setBulkMode(false);
    setShowBulkConfirm(false);
  }, [selectedIds]);

  const exitBulkMode = useCallback(() => {
    setBulkMode(false);
    setSelectedIds(new Set());
  }, []);

  const formatJoinDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  const statCards = [
    { label: t("Clients"), value: totalClients, icon: "people-outline" as keyof typeof Ionicons.glyphMap, color: C.accent },
    ...(canManageBarbers ? [{ label: t("Barbers"), value: totalBarbers, icon: "cut-outline" as keyof typeof Ionicons.glyphMap, color: C.success }] : []),
    { label: t("Online"), value: onlineUsers, icon: "wifi-outline" as keyof typeof Ionicons.glyphMap, color: "#3B82F6" },
  ];

  return (
    <PermissionGate permission="manage_users">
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
        <Text style={[styles.title, { color: C.text }]}>{t("Users")}</Text>
        <View style={styles.headerRight}>
          <Pressable
            onPress={bulkMode ? exitBulkMode : () => setBulkMode(true)}
            style={[styles.bulkToggleBtn, { backgroundColor: bulkMode ? C.accent : C.accent + "15" }]}
          >
            <Ionicons name={bulkMode ? "close" : "checkbox-outline"} size={16} color={bulkMode ? "#fff" : C.accent} />
            <Text style={[styles.bulkToggleText, { color: bulkMode ? "#fff" : C.accent }]}>
              {bulkMode ? t("Cancel") : t("Select")}
            </Text>
          </Pressable>
          <Text style={[styles.count, { color: C.textSecondary }]}>
            {filteredUsers.length} {t("users")}
          </Text>
        </View>
      </View>

      {bulkMode && (
        <View style={[styles.bulkBar, { backgroundColor: C.surface, borderColor: C.border }]}>
          <Text style={[styles.bulkBarText, { color: C.text }]}>
            {selectedIds.size} {t("selected")}
          </Text>
          <View style={styles.bulkBarActions}>
            <Pressable onPress={selectedIds.size === filteredUsers.filter((u) => u.status === "active").length ? deselectAll : selectAll} style={[styles.bulkBarBtn, { backgroundColor: C.accent + "15" }]}>
              <Text style={[styles.bulkBarBtnText, { color: C.accent }]}>
                {selectedIds.size === filteredUsers.filter((u) => u.status === "active").length ? t("Deselect All") : t("Select All")}
              </Text>
            </Pressable>
            <Pressable
              onPress={handleBulkBan}
              disabled={selectedIds.size === 0}
              style={[styles.bulkBarBtn, { backgroundColor: selectedIds.size > 0 ? C.error + "15" : C.border + "30", opacity: selectedIds.size > 0 ? 1 : 0.5 }]}
            >
              <Ionicons name="ban-outline" size={14} color={selectedIds.size > 0 ? C.error : C.textTertiary} />
              <Text style={[styles.bulkBarBtnText, { color: selectedIds.size > 0 ? C.error : C.textTertiary }]}>{t("Ban Selected")}</Text>
            </Pressable>
          </View>
        </View>
      )}

      <View style={styles.statsRow}>
        {statCards.map((s) => (
          <View key={s.label} style={[styles.statCard, { backgroundColor: C.surface }]}>
            <View style={[styles.statIconWrap, { backgroundColor: s.color + "15" }]}>
              <Ionicons name={s.icon} size={18} color={s.color} />
            </View>
            <Text style={[styles.statValue, { color: C.text }]}>{s.value}</Text>
            <Text style={[styles.statLabel, { color: C.textSecondary }]}>{s.label}</Text>
          </View>
        ))}
      </View>

      <View style={[styles.searchBar, { backgroundColor: C.surface, borderColor: C.border }]}>
        <Ionicons name="search-outline" size={18} color={C.textTertiary} />
        <TextInput
          style={[styles.searchInput, { color: C.text }]}
          placeholder={t("Search users...")}
          placeholderTextColor={C.textTertiary}
          value={search}
          onChangeText={setSearch}
          selectionColor={C.accent}
        />
        {search.length > 0 && (
          <Pressable onPress={() => setSearch("")}>
            <Ionicons name="close-circle" size={18} color={C.textTertiary} />
          </Pressable>
        )}
      </View>

      <View style={styles.filterRow}>
        {filters.map((f) => (
          <Pressable
            key={f.key}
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
              {f.label}
            </Text>
          </Pressable>
        ))}
        <View style={{ flex: 1 }} />
        {sortOptions.map((s) => (
          <Pressable
            key={s.key}
            onPress={() => setSortBy(s.key)}
            style={[
              styles.sortChip,
              {
                backgroundColor: sortBy === s.key ? C.accent + "15" : "transparent",
              },
            ]}
          >
            <Ionicons name={s.icon} size={14} color={sortBy === s.key ? C.accent : C.textTertiary} />
          </Pressable>
        ))}
      </View>

      <FlatList
        data={filteredUsers}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 100,
          gap: 10,
        }}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <Pressable onPress={bulkMode ? () => toggleSelectUser(item.id) : () => setSelectedUser(item)}>
            <View style={[styles.userCard, { backgroundColor: C.surface, borderWidth: bulkMode && selectedIds.has(item.id) ? 2 : 0, borderColor: C.accent }]}>
              {bulkMode && (
                <View style={[styles.checkboxWrap, { borderColor: selectedIds.has(item.id) ? C.accent : C.border, backgroundColor: selectedIds.has(item.id) ? C.accent : "transparent" }]}>
                  {selectedIds.has(item.id) && <Ionicons name="checkmark" size={14} color="#fff" />}
                </View>
              )}
              <View style={styles.avatarWrap}>
                <AppAvatar
                  name={item.name}
                  avatarUri={item.avatar}
                  size={44}
                  borderRadius={14}
                  backgroundColor={getAvatarColor(item.id)}
                  fontSize={16}
                />
                <View
                  style={[
                    styles.onlineDot,
                    { backgroundColor: item.isOnline ? C.success : C.error },
                  ]}
                />
              </View>
              <View style={styles.userInfo}>
                <View style={styles.nameRow}>
                  <Text style={[styles.userName, { color: C.text }]} numberOfLines={1}>
                    {item.name}
                  </Text>
                  {item.status === "banned" && (
                    <View style={[styles.bannedBadge, { backgroundColor: C.error + "15" }]}>
                      <Text style={[styles.bannedText, { color: C.error }]}>{t("Banned")}</Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.userEmail, { color: C.textSecondary }]} numberOfLines={1}>
                  {item.email}
                </Text>
                <Text style={[styles.userMeta, { color: C.textTertiary }]} numberOfLines={1}>
                  {item.city} · {formatJoinDate(item.joinDate)}
                </Text>
              </View>
              <View style={[styles.roleBadge, { backgroundColor: item.role === "barber" ? C.accent + "15" : C.success + "15" }]}>
                <Text style={[styles.roleText, { color: item.role === "barber" ? C.accent : C.success }]}>
                  {t(item.role.charAt(0).toUpperCase() + item.role.slice(1))}
                </Text>
              </View>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="people-outline" size={40} color={C.textTertiary} />
            <Text style={[styles.emptyText, { color: C.textSecondary }]}>{t("No users found")}</Text>
          </View>
        }
      />

      <Modal
        visible={selectedUser !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedUser(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: C.background }]}>
            <View style={[styles.modalHandle, { backgroundColor: C.border }]} />

            {selectedUser && (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
                <Pressable onPress={() => setSelectedUser(null)} style={styles.modalClose}>
                  <Ionicons name="close" size={24} color={C.textSecondary} />
                </Pressable>

                <View style={styles.modalHeader}>
                  <AppAvatar
                    name={selectedUser.name}
                    avatarUri={selectedUser.avatar}
                    size={72}
                    borderRadius={22}
                    backgroundColor={getAvatarColor(selectedUser.id)}
                    fontSize={26}
                  />
                  <Text style={[styles.modalName, { color: C.text }]}>{selectedUser.name}</Text>
                  <View style={styles.modalBadgeRow}>
                    <View style={[styles.roleBadgeLg, { backgroundColor: selectedUser.role === "barber" ? C.accent + "15" : C.success + "15" }]}>
                      <Text style={[styles.roleBadgeLgText, { color: selectedUser.role === "barber" ? C.accent : C.success }]}>
                        {t(selectedUser.role.charAt(0).toUpperCase() + selectedUser.role.slice(1))}
                      </Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: selectedUser.status === "active" ? C.success + "15" : C.error + "15" }]}>
                      <View style={[styles.statusDot, { backgroundColor: selectedUser.status === "active" ? C.success : C.error }]} />
                      <Text style={[styles.statusText, { color: selectedUser.status === "active" ? C.success : C.error }]}>
                        {selectedUser.status === "active" ? t("Active") : t("Banned")}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.modalInfoGrid}>
                  {[
                    { icon: "mail-outline" as keyof typeof Ionicons.glyphMap, label: t("Email"), value: selectedUser.email },
                    { icon: "call-outline" as keyof typeof Ionicons.glyphMap, label: t("Phone"), value: selectedUser.phone },
                    { icon: "location-outline" as keyof typeof Ionicons.glyphMap, label: t("City"), value: selectedUser.city },
                    { icon: "calendar-outline" as keyof typeof Ionicons.glyphMap, label: t("Joined"), value: formatJoinDate(selectedUser.joinDate) },
                    { icon: "bookmark-outline" as keyof typeof Ionicons.glyphMap, label: t("Total Bookings"), value: String(selectedUser.totalBookings) },
                    { icon: "wifi-outline" as keyof typeof Ionicons.glyphMap, label: t("Status"), value: selectedUser.isOnline ? t("Online") : t("Offline") },
                  ].map((info) => (
                    <View key={info.label} style={[styles.infoRow, { borderBottomColor: C.border }]}>
                      <View style={styles.infoLeft}>
                        <Ionicons name={info.icon} size={18} color={C.textTertiary} />
                        <Text style={[styles.infoLabel, { color: C.textSecondary }]}>{info.label}</Text>
                      </View>
                      <Text style={[styles.infoValue, { color: C.text }]}>{info.value}</Text>
                    </View>
                  ))}
                </View>

                {selectedUser.status === "banned" && selectedUser.banReason && (
                  <View style={[styles.banDetailsCard, { backgroundColor: C.error + "08", borderColor: C.error + "25" }]}>
                    <View style={styles.banDetailsHeader}>
                      <Ionicons name="ban" size={16} color={C.error} />
                      <Text style={[styles.banDetailsTitle, { color: C.error }]}>{t("Ban Details")}</Text>
                    </View>
                    <View style={styles.banDetailsRow}>
                      <Text style={[styles.banDetailsLabel, { color: C.textSecondary }]}>{t("Reason")}:</Text>
                      <Text style={[styles.banDetailsValue, { color: C.text }]}>{selectedUser.banReason}</Text>
                    </View>
                    {selectedUser.banDuration && (
                      <View style={styles.banDetailsRow}>
                        <Text style={[styles.banDetailsLabel, { color: C.textSecondary }]}>{t("Duration")}:</Text>
                        <Text style={[styles.banDetailsValue, { color: C.text }]}>{selectedUser.banDuration}</Text>
                      </View>
                    )}
                    {selectedUser.banExpiresAt && (
                      <View style={styles.banDetailsRow}>
                        <Text style={[styles.banDetailsLabel, { color: C.textSecondary }]}>{t("Expires")}:</Text>
                        <Text style={[styles.banDetailsValue, { color: C.text }]}>
                          {new Date(selectedUser.banExpiresAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                        </Text>
                      </View>
                    )}
                    {!selectedUser.banExpiresAt && (
                      <View style={styles.banDetailsRow}>
                        <Text style={[styles.banDetailsLabel, { color: C.textSecondary }]}>{t("Expires")}:</Text>
                        <Text style={[styles.banDetailsValue, { color: C.error }]}>{t("Never (Permanent)")}</Text>
                      </View>
                    )}
                  </View>
                )}

                <View style={styles.modalActions}>
                  {selectedUser.status === "active" ? (
                    <Pressable
                      onPress={() => openBanModal(selectedUser.id)}
                      style={[styles.actionBtn, { backgroundColor: C.error + "12" }]}
                    >
                      <Ionicons name="ban-outline" size={20} color={C.error} />
                      <Text style={[styles.actionBtnText, { color: C.error }]}>{t("Ban User")}</Text>
                    </Pressable>
                  ) : (
                    <Pressable
                      onPress={() => unbanUser(selectedUser.id)}
                      style={[styles.actionBtn, { backgroundColor: C.success + "12" }]}
                    >
                      <Ionicons name="checkmark-circle-outline" size={20} color={C.success} />
                      <Text style={[styles.actionBtnText, { color: C.success }]}>{t("Unban User")}</Text>
                    </Pressable>
                  )}

                  <Pressable
                    onPress={() => setSelectedUser(null)}
                    style={[styles.actionBtn, { backgroundColor: C.accent + "12" }]}
                  >
                    <Ionicons name="book-outline" size={20} color={C.accent} />
                    <Text style={[styles.actionBtnText, { color: C.accent }]}>{t("View Bookings")}</Text>
                  </Pressable>
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      <Modal
        visible={showBanModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowBanModal(false)}
      >
        <View style={styles.bulkConfirmOverlay}>
          <Pressable style={styles.bulkConfirmBackdrop} onPress={() => setShowBanModal(false)} />
          <View style={[styles.bulkConfirmCard, { backgroundColor: C.surface, borderColor: C.border }]}>
            <View style={[styles.bulkConfirmIconWrap, { backgroundColor: C.error + "15" }]}>
              <Ionicons name="ban" size={32} color={C.error} />
            </View>
            <Text style={[styles.bulkConfirmTitle, { color: C.text }]}>{t("Ban User")}</Text>
            <Text style={[styles.banModalSubtitle, { color: C.textSecondary }]}>
              {t("Provide a reason and select the ban duration.")}
            </Text>

            <View style={styles.banInputWrap}>
              <Text style={[styles.banInputLabel, { color: C.text }]}>{t("Reason")} *</Text>
              <TextInput
                style={[styles.banInput, { color: C.text, backgroundColor: C.background, borderColor: C.border }]}
                placeholder={t("Enter ban reason...")}
                placeholderTextColor={C.textTertiary}
                value={banReason}
                onChangeText={setBanReason}
                multiline
                numberOfLines={2}
              />
            </View>

            <View style={styles.banInputWrap}>
              <Text style={[styles.banInputLabel, { color: C.text }]}>{t("Duration")}</Text>
              <View style={styles.banDurationsWrap}>
                {BAN_DURATIONS.map((d) => (
                  <Pressable
                    key={d.key}
                    onPress={() => setBanDurationKey(d.key)}
                    style={[
                      styles.banDurChip,
                      {
                        backgroundColor: banDurationKey === d.key ? C.error : C.background,
                        borderColor: banDurationKey === d.key ? C.error : C.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.banDurText,
                        { color: banDurationKey === d.key ? "#fff" : C.textSecondary },
                      ]}
                    >
                      {t(d.label)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.bulkConfirmActions}>
              <Pressable
                onPress={() => setShowBanModal(false)}
                style={[styles.bulkConfirmBtn, { backgroundColor: C.border + "40" }]}
              >
                <Text style={[styles.bulkConfirmBtnText, { color: C.text }]}>{t("Cancel")}</Text>
              </Pressable>
              <Pressable
                onPress={confirmBanUser}
                disabled={!banReason.trim()}
                style={[styles.bulkConfirmBtn, { backgroundColor: banReason.trim() ? C.error : C.border, opacity: banReason.trim() ? 1 : 0.5 }]}
              >
                <Ionicons name="ban-outline" size={16} color="#fff" />
                <Text style={[styles.bulkConfirmBtnText, { color: "#fff" }]}>{t("Confirm Ban")}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showBulkConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => setShowBulkConfirm(false)}
      >
        <View style={styles.bulkConfirmOverlay}>
          <Pressable style={styles.bulkConfirmBackdrop} onPress={() => setShowBulkConfirm(false)} />
          <View style={[styles.bulkConfirmCard, { backgroundColor: C.surface, borderColor: C.border }]}>
            <View style={[styles.bulkConfirmIconWrap, { backgroundColor: C.error + "15" }]}>
              <Ionicons name="warning" size={32} color={C.error} />
            </View>
            <Text style={[styles.bulkConfirmTitle, { color: C.text }]}>{t("Ban Selected Users?")}</Text>
            <Text style={[styles.bulkConfirmMessage, { color: C.textSecondary }]}>
              {t("You are about to ban")} {selectedIds.size} {t("users")}. {t("This action will restrict their access to the platform.")}
            </Text>
            <View style={styles.bulkConfirmActions}>
              <Pressable
                onPress={() => setShowBulkConfirm(false)}
                style={[styles.bulkConfirmBtn, { backgroundColor: C.border + "40" }]}
              >
                <Text style={[styles.bulkConfirmBtnText, { color: C.text }]}>{t("Go Back")}</Text>
              </Pressable>
              <Pressable
                onPress={confirmBulkBan}
                style={[styles.bulkConfirmBtn, { backgroundColor: C.error }]}
              >
                <Ionicons name="ban-outline" size={16} color="#fff" />
                <Text style={[styles.bulkConfirmBtnText, { color: "#fff" }]}>{t("Ban All")}</Text>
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
  bulkToggleBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  bulkToggleText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  title: { fontSize: 26, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  count: { fontSize: 13, fontFamily: "Inter_400Regular" },
  bulkBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: 20,
    marginBottom: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  bulkBarText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  bulkBarActions: {
    flexDirection: "row",
    gap: 8,
  },
  bulkBarBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  bulkBarBtnText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  statsRow: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 20,
    marginBottom: 14,
  },
  statCard: {
    flex: 1,
    alignItems: "center",
    padding: 12,
    borderRadius: 14,
    gap: 6,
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
  },
  statValue: { fontSize: 20, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 11, fontFamily: "Inter_500Medium" },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 20,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
  },
  searchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  filterRow: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 20,
    marginBottom: 16,
    alignItems: "center",
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  sortChip: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  userCard: {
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
  checkboxWrap: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarWrap: { position: "relative" },
  onlineDot: {
    position: "absolute",
    bottom: -1,
    right: -1,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "#fff",
  },
  userInfo: { flex: 1, gap: 2 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  userName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  userEmail: { fontSize: 12, fontFamily: "Inter_400Regular" },
  userMeta: { fontSize: 11, fontFamily: "Inter_400Regular" },
  bannedBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  bannedText: { fontSize: 9, fontFamily: "Inter_600SemiBold" },
  roleBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  roleText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  empty: { alignItems: "center", paddingTop: 60, gap: 8 },
  emptyText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 12,
    maxHeight: "85%",
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 12,
  },
  modalClose: {
    alignSelf: "flex-end",
    padding: 4,
  },
  modalHeader: {
    alignItems: "center",
    gap: 10,
    marginBottom: 20,
  },
  modalName: { fontSize: 22, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  modalBadgeRow: { flexDirection: "row", gap: 8 },
  roleBadgeLg: { paddingHorizontal: 14, paddingVertical: 5, borderRadius: 10 },
  roleBadgeLgText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 10,
  },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  modalInfoGrid: { gap: 0, marginBottom: 20 },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  infoLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  infoLabel: { fontSize: 14, fontFamily: "Inter_500Medium" },
  infoValue: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  modalActions: {
    flexDirection: "row",
    gap: 12,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  actionBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  bulkConfirmOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  bulkConfirmBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(10, 15, 22, 0.55)",
  },
  bulkConfirmCard: {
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
  bulkConfirmIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  bulkConfirmTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
  },
  bulkConfirmMessage: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },
  bulkConfirmActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 8,
    width: "100%",
  },
  bulkConfirmBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
  },
  bulkConfirmBtnText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  banDetailsCard: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 8,
    marginBottom: 16,
  },
  banDetailsHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  banDetailsTitle: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
  },
  banDetailsRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
  },
  banDetailsLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    minWidth: 65,
  },
  banDetailsValue: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    flex: 1,
  },
  banModalSubtitle: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },
  banInputWrap: {
    width: "100%",
    gap: 6,
    marginTop: 4,
  },
  banInputLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  banInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    minHeight: 60,
    textAlignVertical: "top",
  },
  banDurationsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  banDurChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  banDurText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
});
