import React, { useMemo, useState } from "react";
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
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "@/src/context/ThemeContext";
import { useI18n } from "@/src/context/LanguageContext";
import { MOCK_BARBERS, getAvatarColor } from "@/src/data/seed";
import { AppAvatar } from "@/components/AppAvatar";
import { BarberProfile } from "@/src/types";
import { PermissionGate } from "./_layout";

type SortOption = "name" | "rating" | "reviews" | "experience";

export default function AdminBarbersScreen() {
  const insets = useSafeAreaInsets();
  const { colors: C } = useAppTheme();
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("rating");
  const [selectedBarber, setSelectedBarber] = useState<BarberProfile | null>(null);

  const totalBarbers = MOCK_BARBERS.length;
  const onlineNow = MOCK_BARBERS.filter((b) => b.isOnline).length;
  const avgRating = totalBarbers > 0
    ? MOCK_BARBERS.reduce((sum, b) => sum + b.rating, 0) / totalBarbers
    : 0;

  const filteredBarbers = useMemo(() => {
    let barbers = [...MOCK_BARBERS];
    if (search.trim()) {
      const q = search.toLowerCase();
      barbers = barbers.filter(
        (b) =>
          b.name.toLowerCase().includes(q) ||
          b.location.toLowerCase().includes(q) ||
          b.specialties.some((s) => s.toLowerCase().includes(q))
      );
    }
    barbers.sort((a, b) => {
      switch (sortBy) {
        case "name":
          return a.name.localeCompare(b.name);
        case "rating":
          return b.rating - a.rating;
        case "reviews":
          return b.reviewCount - a.reviewCount;
        case "experience":
          return b.yearsExperience - a.yearsExperience;
        default:
          return 0;
      }
    });
    return barbers;
  }, [search, sortBy]);

  const sortOptions: { key: SortOption; label: string }[] = [
    { key: "rating", label: t("Rating") },
    { key: "reviews", label: t("Reviews") },
    { key: "experience", label: t("Experience") },
    { key: "name", label: t("Name") },
  ];

  const renderStars = (rating: number) => {
    const stars = [];
    const full = Math.floor(rating);
    const half = rating - full >= 0.5;
    for (let i = 0; i < full; i++) {
      stars.push(
        <Ionicons key={`f${i}`} name="star" size={12} color="#F59E0B" />
      );
    }
    if (half) {
      stars.push(
        <Ionicons key="h" name="star-half" size={12} color="#F59E0B" />
      );
    }
    const remaining = 5 - full - (half ? 1 : 0);
    for (let i = 0; i < remaining; i++) {
      stars.push(
        <Ionicons key={`e${i}`} name="star-outline" size={12} color="#F59E0B" />
      );
    }
    return stars;
  };

  return (
    <PermissionGate permission="manage_barbers">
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
        <Text style={[styles.title, { color: C.text }]}>{t("Barbers")}</Text>
        <Text style={[styles.count, { color: C.textSecondary }]}>
          {filteredBarbers.length} {t("barbers")}
        </Text>
      </View>

      <View style={styles.statsRow}>
        <View style={[styles.statCard, { backgroundColor: C.surface }]}>
          <Ionicons name="people" size={20} color={C.accent} />
          <Text style={[styles.statValue, { color: C.text }]}>{totalBarbers}</Text>
          <Text style={[styles.statLabel, { color: C.textSecondary }]}>{t("Total")}</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: C.surface }]}>
          <Ionicons name="star" size={20} color="#F59E0B" />
          <Text style={[styles.statValue, { color: C.text }]}>{avgRating.toFixed(1)}</Text>
          <Text style={[styles.statLabel, { color: C.textSecondary }]}>{t("Avg Rating")}</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: C.surface }]}>
          <View style={[styles.onlineIndicator, { backgroundColor: C.success }]} />
          <Text style={[styles.statValue, { color: C.text }]}>{onlineNow}</Text>
          <Text style={[styles.statLabel, { color: C.textSecondary }]}>{t("Online")}</Text>
        </View>
      </View>

      <View style={[styles.searchBar, { backgroundColor: C.surface, borderColor: C.border }]}>
        <Ionicons name="search-outline" size={18} color={C.textTertiary} />
        <TextInput
          style={[styles.searchInput, { color: C.text }]}
          placeholder={t("Search barbers...")}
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

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.sortRow}
      >
        {sortOptions.map((s) => (
          <Pressable
            key={s.key}
            onPress={() => setSortBy(s.key)}
            style={[
              styles.sortChip,
              {
                backgroundColor: sortBy === s.key ? C.accent : C.surface,
                borderColor: sortBy === s.key ? C.accent : C.border,
              },
            ]}
          >
            <Text
              style={[
                styles.sortText,
                { color: sortBy === s.key ? "#fff" : C.textSecondary },
              ]}
            >
              {s.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <FlatList
        data={filteredBarbers}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 100,
          gap: 12,
        }}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => setSelectedBarber(item)}
            style={[styles.barberCard, { backgroundColor: C.surface }]}
          >
            <View style={styles.cardTop}>
              <View style={styles.avatarWrap}>
                <AppAvatar
                  name={item.name}
                  avatarUri={item.avatar}
                  size={52}
                  borderRadius={16}
                  backgroundColor={getAvatarColor(item.id)}
                  fontSize={18}
                />
                <View
                  style={[
                    styles.onlineDot,
                    { backgroundColor: item.isOnline ? C.success : C.error },
                  ]}
                />
              </View>
              <View style={styles.cardInfo}>
                <Text style={[styles.barberName, { color: C.text }]} numberOfLines={1}>
                  {item.name}
                </Text>
                <View style={styles.ratingRow}>
                  {renderStars(item.rating)}
                  <Text style={[styles.ratingText, { color: C.textSecondary }]}>
                    {item.rating}
                  </Text>
                </View>
                <View style={styles.locationRow}>
                  <Ionicons name="location-outline" size={13} color={C.textTertiary} />
                  <Text style={[styles.locationText, { color: C.textSecondary }]} numberOfLines={1}>
                    {item.location}
                  </Text>
                </View>
              </View>
            </View>
            <View style={[styles.cardBottom, { borderTopColor: C.border }]}>
              <View style={styles.cardStat}>
                <Ionicons name="cut-outline" size={14} color={C.textTertiary} />
                <Text style={[styles.cardStatText, { color: C.textSecondary }]}>
                  {item.services.length} {t("services")}
                </Text>
              </View>
              <View style={styles.cardStat}>
                <Ionicons name="chatbubble-outline" size={14} color={C.textTertiary} />
                <Text style={[styles.cardStatText, { color: C.textSecondary }]}>
                  {item.reviewCount} {t("reviews")}
                </Text>
              </View>
              <View style={styles.cardStat}>
                <Ionicons name="time-outline" size={14} color={C.textTertiary} />
                <Text style={[styles.cardStatText, { color: C.textSecondary }]}>
                  {item.yearsExperience} {t("yrs")}
                </Text>
              </View>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="cut-outline" size={40} color={C.textTertiary} />
            <Text style={[styles.emptyText, { color: C.textSecondary }]}>
              {t("No barbers found")}
            </Text>
          </View>
        }
      />

      <Modal
        visible={!!selectedBarber}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedBarber(null)}
      >
        {selectedBarber && (
          <View style={[styles.modalOverlay]}>
            <View
              style={[
                styles.modalContent,
                {
                  backgroundColor: C.background,
                  paddingBottom: insets.bottom + 20,
                },
              ]}
            >
              <View style={styles.modalHandle}>
                <View style={[styles.handleBar, { backgroundColor: C.border }]} />
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.modalHeader}>
                  <AppAvatar
                    name={selectedBarber.name}
                    avatarUri={selectedBarber.avatar}
                    size={72}
                    borderRadius={22}
                    backgroundColor={getAvatarColor(selectedBarber.id)}
                    fontSize={24}
                  />
                  <View style={styles.modalHeaderInfo}>
                    <Text style={[styles.modalName, { color: C.text }]}>
                      {selectedBarber.name}
                    </Text>
                    <View style={styles.ratingRow}>
                      {renderStars(selectedBarber.rating)}
                      <Text style={[styles.ratingText, { color: C.textSecondary }]}>
                        {selectedBarber.rating} ({selectedBarber.reviewCount})
                      </Text>
                    </View>
                    <View style={styles.locationRow}>
                      <Ionicons name="location-outline" size={14} color={C.textTertiary} />
                      <Text style={[styles.locationText, { color: C.textSecondary }]}>
                        {selectedBarber.location}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor: selectedBarber.isOnline
                            ? C.success + "20"
                            : C.error + "20",
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.statusDot,
                          {
                            backgroundColor: selectedBarber.isOnline
                              ? C.success
                              : C.error,
                          },
                        ]}
                      />
                      <Text
                        style={[
                          styles.statusText,
                          {
                            color: selectedBarber.isOnline ? C.success : C.error,
                          },
                        ]}
                      >
                        {selectedBarber.isOnline ? t("Online") : t("Offline")}
                      </Text>
                    </View>
                  </View>
                </View>

                <Text style={[styles.modalBio, { color: C.textSecondary }]}>
                  {selectedBarber.bio}
                </Text>

                <View style={styles.modalStatsRow}>
                  <View style={[styles.modalStatCard, { backgroundColor: C.surface }]}>
                    <Text style={[styles.modalStatValue, { color: C.text }]}>
                      {selectedBarber.yearsExperience}
                    </Text>
                    <Text style={[styles.modalStatLabel, { color: C.textSecondary }]}>
                      {t("Years Exp.")}
                    </Text>
                  </View>
                  <View style={[styles.modalStatCard, { backgroundColor: C.surface }]}>
                    <Text style={[styles.modalStatValue, { color: C.text }]}>
                      {selectedBarber.completedCuts.toLocaleString()}
                    </Text>
                    <Text style={[styles.modalStatLabel, { color: C.textSecondary }]}>
                      {t("Cuts Done")}
                    </Text>
                  </View>
                  <View style={[styles.modalStatCard, { backgroundColor: C.surface }]}>
                    <Text style={[styles.modalStatValue, { color: C.text }]}>
                      {selectedBarber.services.length}
                    </Text>
                    <Text style={[styles.modalStatLabel, { color: C.textSecondary }]}>
                      {t("Services")}
                    </Text>
                  </View>
                </View>

                <View style={styles.modalSection}>
                  <Text style={[styles.sectionTitle, { color: C.text }]}>
                    {t("Specialties")}
                  </Text>
                  <View style={styles.specialtiesWrap}>
                    {selectedBarber.specialties.map((s, i) => (
                      <View
                        key={i}
                        style={[styles.specialtyChip, { backgroundColor: C.accent + "15" }]}
                      >
                        <Text style={[styles.specialtyText, { color: C.accent }]}>
                          {s}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>

                <View style={styles.modalSection}>
                  <Text style={[styles.sectionTitle, { color: C.text }]}>
                    {t("Services")}
                  </Text>
                  {selectedBarber.services.map((svc) => (
                    <View
                      key={svc.id}
                      style={[styles.serviceRow, { backgroundColor: C.surface }]}
                    >
                      <View style={styles.serviceInfo}>
                        <Text style={[styles.serviceName, { color: C.text }]}>
                          {svc.name}
                        </Text>
                        {svc.description ? (
                          <Text
                            style={[styles.serviceDesc, { color: C.textSecondary }]}
                            numberOfLines={1}
                          >
                            {svc.description}
                          </Text>
                        ) : null}
                      </View>
                      <View style={styles.serviceRight}>
                        <Text style={[styles.servicePrice, { color: C.accent }]}>
                          {svc.price} MAD
                        </Text>
                        <Text style={[styles.serviceDuration, { color: C.textTertiary }]}>
                          {svc.duration} min
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>

                {selectedBarber.reviews.length > 0 && (
                  <View style={styles.modalSection}>
                    <Text style={[styles.sectionTitle, { color: C.text }]}>
                      {t("Recent Reviews")}
                    </Text>
                    {selectedBarber.reviews.slice(0, 3).map((rev) => (
                      <View
                        key={rev.id}
                        style={[styles.reviewCard, { backgroundColor: C.surface }]}
                      >
                        <View style={styles.reviewHeader}>
                          <Text style={[styles.reviewClient, { color: C.text }]}>
                            {rev.clientName}
                          </Text>
                          <View style={styles.ratingRow}>
                            {renderStars(rev.rating)}
                          </View>
                        </View>
                        <Text style={[styles.reviewComment, { color: C.textSecondary }]}>
                          {rev.comment}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </ScrollView>

              <Pressable
                onPress={() => setSelectedBarber(null)}
                style={[styles.closeButton, { backgroundColor: C.accent }]}
              >
                <Text style={styles.closeButtonText}>{t("Close")}</Text>
              </Pressable>
            </View>
          </View>
        )}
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
  title: { fontSize: 26, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  count: { fontSize: 13, fontFamily: "Inter_400Regular" },
  statsRow: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 20,
    marginBottom: 14,
  },
  statCard: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 14,
    gap: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  statValue: { fontSize: 20, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 11, fontFamily: "Inter_500Medium" },
  onlineIndicator: { width: 10, height: 10, borderRadius: 5 },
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
  sortRow: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  sortChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  sortText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  barberCard: {
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  cardTop: {
    flexDirection: "row",
    gap: 14,
    marginBottom: 12,
  },
  avatarWrap: { position: "relative" },
  onlineDot: {
    position: "absolute",
    bottom: -1,
    right: -1,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: "#fff",
  },
  cardInfo: { flex: 1, gap: 4 },
  barberName: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  ratingText: { fontSize: 12, fontFamily: "Inter_500Medium", marginLeft: 2 },
  locationRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  locationText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  cardBottom: {
    flexDirection: "row",
    justifyContent: "space-around",
    borderTopWidth: 1,
    paddingTop: 12,
  },
  cardStat: { flexDirection: "row", alignItems: "center", gap: 5 },
  cardStatText: { fontSize: 12, fontFamily: "Inter_500Medium" },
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
    maxHeight: "90%",
    paddingHorizontal: 20,
  },
  modalHandle: { alignItems: "center", paddingVertical: 12 },
  handleBar: { width: 40, height: 4, borderRadius: 2 },
  modalHeader: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 16,
  },
  modalHeaderInfo: { flex: 1, gap: 4 },
  modalName: { fontSize: 22, fontFamily: "Inter_700Bold" },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 4,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  modalBio: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
    marginBottom: 16,
  },
  modalStatsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 20,
  },
  modalStatCard: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 12,
    gap: 2,
  },
  modalStatValue: { fontSize: 18, fontFamily: "Inter_700Bold" },
  modalStatLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  modalSection: { marginBottom: 20 },
  sectionTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 10,
  },
  specialtiesWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  specialtyChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  specialtyText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  serviceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
  },
  serviceInfo: { flex: 1, gap: 2, marginRight: 12 },
  serviceName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  serviceDesc: { fontSize: 12, fontFamily: "Inter_400Regular" },
  serviceRight: { alignItems: "flex-end", gap: 2 },
  servicePrice: { fontSize: 14, fontFamily: "Inter_700Bold" },
  serviceDuration: { fontSize: 11, fontFamily: "Inter_400Regular" },
  reviewCard: {
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
  },
  reviewHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  reviewClient: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  reviewComment: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },
  closeButton: {
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 8,
  },
  closeButtonText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
});
