import React from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useBookings } from "@/src/context/BookingContext";
import { getInitials, getAvatarColor } from "@/src/data/seed";
import { BarberProfile } from "@/src/types";
import Colors from "@/constants/colors";
import * as Haptics from "expo-haptics";
import { useI18n } from "@/src/context/LanguageContext";
import { useAppTheme } from "@/src/context/ThemeContext";
import { useBarberCatalog } from "@/src/hooks/useBarberCatalog";

export default function FavoritesScreen() {
  const insets = useSafeAreaInsets();
  const { favorites, toggleFavorite } = useBookings();
  const { barbers: allBarbers } = useBarberCatalog();
  const { colors: C } = useAppTheme();
  const { t } = useI18n();

  const savedBarbers = allBarbers.filter((b) => favorites.includes(b.id));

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
        <Text style={[styles.headerTitle, { color: C.text }]}>{t("Saved")}</Text>
        <Text style={[styles.headerSub, { color: C.textSecondary }]}>
          {t(
            savedBarbers.length === 1 ? "{count} barber found" : "{count} barbers found",
            { count: savedBarbers.length }
          )}
        </Text>
      </View>

      <FlatList
        data={savedBarbers}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 80 },
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View style={[styles.emptyIconBg, { backgroundColor: C.surface }]}>
              <Ionicons name="heart-outline" size={40} color={C.accent} />
            </View>
            <Text style={[styles.emptyTitle, { color: C.text }]}>{t("No saved barbers yet")}</Text>
            <Text style={[styles.emptyDesc, { color: C.textSecondary }]}>
              {t("Tap the heart on any barber to save them for later")}
            </Text>
            <Pressable
              onPress={() => router.push("/(client)/explore")}
              style={({ pressed }) => [styles.exploreBtn, { backgroundColor: C.accent, opacity: pressed ? 0.8 : 1 }]}
            >
              <Text style={styles.exploreBtnText}>{t("Explore Barbers")}</Text>
            </Pressable>
          </View>
        }
        renderItem={({ item }) => (
          <FavoriteCard
            barber={item}
            onUnfave={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              toggleFavorite(item.id);
            }}
            C={C}
          />
        )}
      />
    </View>
  );
}

function FavoriteCard({
  barber,
  onUnfave,
  C,
}: {
  barber: BarberProfile;
  onUnfave: () => void;
  C: (typeof Colors)["light"];
}) {
  const { t } = useI18n();
  const minPrice = Math.min(...barber.services.map((s) => s.price));
  const openBarberReviews = () =>
    router.push({ pathname: "/barber/[id]", params: { id: barber.id, tab: "reviews", rate: "1" } });

  return (
    <Pressable
      onPress={() => router.push({ pathname: "/barber/[id]", params: { id: barber.id } })}
      style={({ pressed }) => [styles.card, { backgroundColor: C.surface, opacity: pressed ? 0.95 : 1 }]}
    >
      <View style={[styles.avatar, { backgroundColor: getAvatarColor(barber.id) }]}>
        <Text style={styles.avatarText}>{getInitials(barber.name)}</Text>
        <View
          style={[
            styles.presenceDot,
            barber.isOnline ? styles.presenceOnlineDot : styles.presenceOfflineDot,
          ]}
        />
      </View>

      <View style={styles.info}>
        <View style={styles.nameRow}>
          <Text style={[styles.name, { color: C.cardTitle }]}>{barber.name}</Text>
          <Pressable onPress={onUnfave} style={styles.heartBtn}>
            <Ionicons name="heart" size={22} color={C.cardPrice} />
          </Pressable>
        </View>

        <View style={styles.locationRow}>
          <Ionicons name="location-outline" size={12} color={C.cardMeta} />
          <Text style={[styles.location, { color: C.cardSubtitle }]}>{barber.location}</Text>
        </View>

        <View style={styles.bottomRow}>
          <Pressable
            onPress={(event) => {
              event.stopPropagation?.();
              openBarberReviews();
            }}
            style={({ pressed }) => [styles.ratingRow, styles.ratingRowPressable, { opacity: pressed ? 0.85 : 1 }]}
          >
            <Ionicons name="star" size={12} color="#F59E0B" />
            <Text style={[styles.rating, { color: C.star }]}>{barber.rating.toFixed(1)}</Text>
            <Text style={[styles.reviews, { color: C.cardMeta }]}>({barber.reviewCount})</Text>
          </Pressable>
          <Text style={[styles.price, { color: C.cardPrice }]}>
            {t("From {price} MAD", { price: minPrice })}
          </Text>
        </View>

        <View style={styles.specialties}>
          {barber.specialties.slice(0, 2).map((s) => (
            <View key={s} style={[styles.specialty, { backgroundColor: C.borderLight }]}>
              <Text style={[styles.specialtyText, { color: C.cardMeta }]}>{t(s)}</Text>
            </View>
          ))}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 16, gap: 4 },
  headerTitle: { fontSize: 26, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  headerSub: { fontSize: 14, fontFamily: "Inter_400Regular" },
  list: { paddingHorizontal: 20, paddingTop: 14, gap: 12 },
  card: {
    flexDirection: "row",
    gap: 14,
    padding: 16,
    borderRadius: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  avatarText: { color: "#FFEFD5", fontFamily: "Inter_700Bold", fontSize: 22 },
  presenceDot: {
    position: "absolute",
    bottom: -1,
    right: -1,
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2.5,
    borderColor: "#FCE7CC",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.25,
    shadowRadius: 2,
    elevation: 4,
  },
  presenceOnlineDot: { backgroundColor: "#10B981" },
  presenceOfflineDot: { backgroundColor: "#9CA3AF" },
  info: { flex: 1, gap: 5 },
  nameRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  name: { fontSize: 15, fontFamily: "Inter_600SemiBold", flex: 1 },
  heartBtn: { padding: 4 },
  locationRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  location: { fontSize: 12, fontFamily: "Inter_400Regular", flex: 1 },
  bottomRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 3 },
  ratingRowPressable: { borderRadius: 8, paddingHorizontal: 2, paddingVertical: 1 },
  rating: { fontSize: 13, fontFamily: "Inter_700Bold" },
  reviews: { fontSize: 11, fontFamily: "Inter_400Regular" },
  price: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  specialties: { flexDirection: "row", flexWrap: "wrap", gap: 5 },
  specialty: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 5 },
  specialtyText: { fontSize: 10, fontFamily: "Inter_400Regular" },
  emptyState: { alignItems: "center", gap: 14, paddingTop: 80, paddingHorizontal: 40 },
  emptyIconBg: {
    width: 90,
    height: 90,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", textAlign: "center" },
  emptyDesc: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 22 },
  exploreBtn: {
    
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 6,
  },
  exploreBtnText: { color: "#fff", fontFamily: "Inter_600SemiBold", fontSize: 15 },
});
