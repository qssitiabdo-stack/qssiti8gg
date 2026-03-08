import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, Feather } from "@expo/vector-icons";
import { useAuth } from "@/src/context/AuthContext";
import { useBookings } from "@/src/context/BookingContext";
import { CATEGORIES, getAvatarColor } from "@/src/data/seed";
import { BarberProfile } from "@/src/types";
import Colors from "@/constants/colors";
import { AppAvatar } from "@/components/AppAvatar";
import { useI18n } from "@/src/context/LanguageContext";
import { useAppTheme } from "@/src/context/ThemeContext";
import { useNotifications } from "@/src/context/NotificationContext";
import { useBarberCatalog } from "@/src/hooks/useBarberCatalog";

const FEATURED_CARD_WIDTH = 180;
const FEATURED_CARD_GAP = 14;
const FEATURED_AUTO_SCROLL_STEP = 0.8;
const FEATURED_AUTO_SCROLL_TICK_MS = 16;
const FEATURED_AUTO_SCROLL_RESUME_DELAY_MS = 1200;
const SCREEN_SIDE_PADDING = 24;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { isFavorite, toggleFavorite } = useBookings();
  const { colors: C } = useAppTheme();
  const { t } = useI18n();
  const { getUnreadCount } = useNotifications();
  const { barbers: allBarbers } = useBarberCatalog();
  const featuredScrollRef = useRef<ScrollView | null>(null);
  const featuredOffsetRef = useRef(0);
  const featuredResumeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isFeaturedAutoScrollPaused, setIsFeaturedAutoScrollPaused] = useState(false);
  const unreadCount = user ? getUnreadCount(user.id) : 0;

  const filteredBarbers = allBarbers.filter((b) => {
    const matchesSearch =
      !searchQuery ||
      b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.specialties.some((s) => s.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory =
      !selectedCategory ||
      b.specialties.some((s) => s.toLowerCase().includes(selectedCategory.toLowerCase())) ||
      b.services.some((s) => s.name.toLowerCase().includes(selectedCategory.toLowerCase()));
    return matchesSearch && matchesCategory;
  });

  const featuredBarbers = useMemo(
    () =>
      [...allBarbers]
        .sort((a, b) => {
          if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
          if (b.rating !== a.rating) return b.rating - a.rating;
          return b.reviewCount - a.reviewCount;
        })
        .slice(0, 12),
    [allBarbers]
  );
  const featuredLoopBarbers = useMemo(
    () =>
      featuredBarbers.length > 1
        ? [...featuredBarbers, ...featuredBarbers]
        : featuredBarbers,
    [featuredBarbers]
  );
  const featuredLoopWidth = useMemo(() => {
    if (featuredBarbers.length <= 1) return 0;
    return (
      featuredBarbers.length * FEATURED_CARD_WIDTH +
      Math.max(featuredBarbers.length - 1, 0) * FEATURED_CARD_GAP
    );
  }, [featuredBarbers.length]);
  const showFeaturedSection = !searchQuery && !selectedCategory;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? t("Good morning") : hour < 18 ? t("Good afternoon") : t("Good evening");
  const userArea = [user?.district, user?.city].filter(Boolean).join(", ");

  const normalizeFeaturedOffset = useCallback((offset: number) => {
    if (featuredLoopWidth <= 0) return 0;
    if (offset < 0) return 0;
    if (offset < featuredLoopWidth) return offset;
    return offset % featuredLoopWidth;
  }, [featuredLoopWidth]);

  function clearFeaturedResumeTimer() {
    if (!featuredResumeTimeoutRef.current) return;
    clearTimeout(featuredResumeTimeoutRef.current);
    featuredResumeTimeoutRef.current = null;
  }

  function pauseFeaturedAutoScroll() {
    if (featuredLoopWidth <= 0) return;
    clearFeaturedResumeTimer();
    setIsFeaturedAutoScrollPaused(true);
  }

  function scheduleFeaturedAutoScrollResume() {
    if (featuredLoopWidth <= 0) return;
    clearFeaturedResumeTimer();
    featuredResumeTimeoutRef.current = setTimeout(() => {
      setIsFeaturedAutoScrollPaused(false);
    }, FEATURED_AUTO_SCROLL_RESUME_DELAY_MS);
  }

  useEffect(() => {
    return () => {
      clearFeaturedResumeTimer();
    };
  }, []);

  useEffect(() => {
    featuredOffsetRef.current = 0;
    featuredScrollRef.current?.scrollTo({ x: 0, animated: false });
    setIsFeaturedAutoScrollPaused(false);

    if (!showFeaturedSection || featuredLoopWidth <= 0) return;

    clearFeaturedResumeTimer();
  }, [featuredLoopWidth, showFeaturedSection]);

  useEffect(() => {
    if (!showFeaturedSection || featuredLoopWidth <= 0 || isFeaturedAutoScrollPaused) return;

    const timer = setInterval(() => {
      const nextOffset = normalizeFeaturedOffset(
        featuredOffsetRef.current + FEATURED_AUTO_SCROLL_STEP
      );

      featuredOffsetRef.current = nextOffset;
      featuredScrollRef.current?.scrollTo({ x: nextOffset, animated: false });
    }, FEATURED_AUTO_SCROLL_TICK_MS);

    return () => clearInterval(timer);
  }, [
    featuredLoopWidth,
    isFeaturedAutoScrollPaused,
    normalizeFeaturedOffset,
    showFeaturedSection,
  ]);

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
          <Text style={[styles.userName, { color: C.text }]}>
            {user?.name?.split(" ")[0] || t("Welcome")}
          </Text>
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
            onPress={() => router.push("/(client)/profile")}
            style={styles.avatarButton}
          >
            <AppAvatar
              name={user?.name || "User"}
              avatarUri={user?.avatar}
              size={44}
              borderRadius={22}
              backgroundColor={C.accent}
              fontSize={16}
            />
          </Pressable>
        </View>
      </View>

      <View style={[styles.searchContainer, { backgroundColor: C.surface, borderColor: C.border }]}>
        <Ionicons name="search-outline" size={18} color={C.textTertiary} />
        <TextInput
          style={[styles.searchInput, { color: C.text }]}
          placeholder={t("Search barbers, services...")}
          placeholderTextColor={C.textTertiary}
          value={searchQuery}
          onChangeText={setSearchQuery}
          selectionColor={C.accent}
        />
        {searchQuery.length > 0 && (
          <Pressable onPress={() => setSearchQuery("")}>
            <Ionicons name="close-circle" size={18} color={C.textTertiary} />
          </Pressable>
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoriesContainer}
      >
        <Pressable
          onPress={() => setSelectedCategory(null)}
          style={[
            styles.categoryChip,
            { backgroundColor: !selectedCategory ? C.accent : C.surface, borderColor: !selectedCategory ? C.accent : C.border },
          ]}
        >
          <Text style={[styles.categoryText, { color: !selectedCategory ? "#fff" : C.textSecondary }]}>
            {t("All")}
          </Text>
        </Pressable>
        {CATEGORIES.map((cat) => (
          <Pressable
            key={cat.id}
            onPress={() => setSelectedCategory(selectedCategory === cat.label ? null : cat.label)}
            style={[
              styles.categoryChip,
              {
                backgroundColor: selectedCategory === cat.label ? C.accent : C.surface,
                borderColor: selectedCategory === cat.label ? C.accent : C.border,
              },
            ]}
          >
            <Text
              style={[
                styles.categoryText,
                { color: selectedCategory === cat.label ? "#fff" : C.textSecondary },
              ]}
            >
              {t(cat.label)}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {showFeaturedSection && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: C.text }]}>{t("Featured")}</Text>
            <Pressable onPress={() => setSelectedCategory(null)}>
              <Text style={[styles.seeAll, { color: C.accent }]}>{t("See all")}</Text>
            </Pressable>
          </View>
          <ScrollView
            ref={featuredScrollRef}
            style={styles.featuredScroll}
            horizontal
            showsHorizontalScrollIndicator={false}
            bounces={false}
            alwaysBounceHorizontal={false}
            overScrollMode="never"
            scrollEventThrottle={16}
            contentContainerStyle={styles.featuredScrollContent}
            onScroll={(event) => {
              const offsetX = event.nativeEvent.contentOffset.x;
              featuredOffsetRef.current = offsetX;
            }}
            onScrollBeginDrag={pauseFeaturedAutoScroll}
            onScrollEndDrag={scheduleFeaturedAutoScrollResume}
            onMomentumScrollEnd={(event) => {
              const offsetX = event.nativeEvent.contentOffset.x;
              const normalizedOffset = normalizeFeaturedOffset(offsetX);
              featuredOffsetRef.current = normalizedOffset;

              if (normalizedOffset !== offsetX) {
                featuredScrollRef.current?.scrollTo({ x: normalizedOffset, animated: false });
              }

              scheduleFeaturedAutoScrollResume();
            }}
            onTouchStart={pauseFeaturedAutoScroll}
            onTouchEnd={scheduleFeaturedAutoScrollResume}
          >
            {featuredLoopBarbers.map((barber, index) => (
              <FeaturedCard
                key={`${barber.id}-${index}`}
                barber={barber}
                isFav={isFavorite(barber.id)}
                onToggleFav={() => toggleFavorite(barber.id)}
                C={C}
              />
            ))}
          </ScrollView>
        </View>
      )}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: C.text }]}>
            {searchQuery || selectedCategory ? t("Results") : t("Nearby Barbers")}
          </Text>
          <Text style={[styles.sectionCount, { color: C.textSecondary }]}>
            {t("{count} found", { count: filteredBarbers.length })}
          </Text>
        </View>
        {filteredBarbers.length === 0 ? (
          <View style={styles.emptyState}>
            <Feather name="search" size={40} color={C.textTertiary} />
            <Text style={[styles.emptyTitle, { color: C.text }]}>{t("No barbers found")}</Text>
            <Text style={[styles.emptyDesc, { color: C.textSecondary }]}>
              {t("Try adjusting your search or filters")}
            </Text>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {filteredBarbers.map((barber) => (
              <BarberListCard
                key={barber.id}
                barber={barber}
                isFav={isFavorite(barber.id)}
                onToggleFav={() => toggleFavorite(barber.id)}
                C={C}
              />
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

function FeaturedCard({
  barber,
  isFav,
  onToggleFav,
  C,
}: {
  barber: BarberProfile;
  isFav: boolean;
  onToggleFav: () => void;
  C: (typeof Colors)["light"];
}) {
  const { t } = useI18n();
  const featuredNameColor = "#FFDDB0";
  const featuredCityColor = "#B8C6FF";
  const featuredRatingColor = "#FFE08A";
  const featuredMetaColor = "#C6D1FF";
  const openBarberReviews = () =>
    router.push({ pathname: "/barber/[id]", params: { id: barber.id, tab: "reviews", rate: "1" } });

  return (
    <Pressable
      onPress={() => router.push({ pathname: "/barber/[id]", params: { id: barber.id } })}
      style={({ pressed }) => [styles.featuredCard, { opacity: pressed ? 0.95 : 1 }]}
    >
      <LinearGradient
        colors={[getAvatarColor(barber.id) + "30", "#2E3F5B"]}
        style={styles.featuredGradient}
      >
        <Pressable onPress={onToggleFav} style={styles.favBtnFeatured}>
          <Ionicons
            name={isFav ? "heart" : "heart-outline"}
            size={18}
            color={isFav ? C.cardPrice : C.cardSubtitle}
          />
        </Pressable>

        <AppAvatar
          name={barber.name}
          avatarUri={barber.avatar}
          size={56}
          borderRadius={18}
          backgroundColor={getAvatarColor(barber.id)}
          style={styles.featuredAvatar}
          fontSize={20}
        />

        <View style={[styles.statusBadge, barber.isOnline ? styles.onlineBadge : styles.offlineBadge]}>
          <View style={[styles.statusDot, barber.isOnline ? styles.onlineDot : styles.offlineDot]} />
          <Text style={[styles.statusText, barber.isOnline ? styles.onlineText : styles.offlineText]}>
            {barber.isOnline ? t("Available") : t("Offline")}
          </Text>
        </View>

        <View style={styles.featuredInfo}>
          <Text style={[styles.featuredName, { color: featuredNameColor }]} numberOfLines={1}>
            {barber.name}
          </Text>
          <Text style={[styles.featuredCity, { color: featuredCityColor }]} numberOfLines={1}>
            {barber.city}
          </Text>
          <Pressable
            onPress={(event) => {
              event.stopPropagation?.();
              openBarberReviews();
            }}
            style={({ pressed }) => [
              styles.ratingRow,
              styles.ratingRowPressable,
              { opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <Ionicons name="star" size={12} color="#F59E0B" />
            <Text style={[styles.ratingText, { color: featuredRatingColor }]}>{barber.rating.toFixed(1)}</Text>
            <Text style={[styles.reviewsText, { color: featuredMetaColor }]}>({barber.reviewCount})</Text>
          </Pressable>
          <Text style={[styles.featuredPrice, { color: C.cardPrice }]}>
            {t("From {price} MAD", {
              price: Math.min(...barber.services.map((s) => s.price)),
            })}
          </Text>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

function BarberListCard({
  barber,
  isFav,
  onToggleFav,
  C,
}: {
  barber: BarberProfile;
  isFav: boolean;
  onToggleFav: () => void;
  C: (typeof Colors)["light"];
}) {
  const { t } = useI18n();
  const openBarberReviews = () =>
    router.push({ pathname: "/barber/[id]", params: { id: barber.id, tab: "reviews", rate: "1" } });

  return (
    <Pressable
      onPress={() => router.push({ pathname: "/barber/[id]", params: { id: barber.id } })}
      style={({ pressed }) => [styles.barberCard, { backgroundColor: C.surface, opacity: pressed ? 0.96 : 1 }]}
    >
      <View style={styles.barberAvatarWrap}>
        <AppAvatar
          name={barber.name}
          avatarUri={barber.avatar}
          size={56}
          borderRadius={18}
          backgroundColor={getAvatarColor(barber.id)}
          style={styles.barberAvatar}
          fontSize={18}
        />
        <View
          style={[
            styles.barberPresenceDot,
            barber.isOnline ? styles.barberOnlineDot : styles.barberOfflineDot,
          ]}
        />
      </View>
      <Pressable
        onPress={(event) => {
          event.stopPropagation?.();
          openBarberReviews();
        }}
        style={({ pressed }) => [styles.cornerRatingBadge, { opacity: pressed ? 0.85 : 1 }]}
      >
        <Ionicons name="star" size={11} color="#F59E0B" />
        <Text style={styles.cornerRatingText}>{barber.rating.toFixed(1)}</Text>
      </Pressable>

      <View style={styles.barberInfo}>
        <View style={styles.barberNameRow}>
          <Text style={[styles.barberName, { color: C.cardTitle }]} numberOfLines={1}>{barber.name}</Text>
        </View>

        <Text style={[styles.barberLocation, { color: C.cardSubtitle }]} numberOfLines={1}>
          <Ionicons name="location-outline" size={12} color={C.cardMeta} /> {barber.location}
        </Text>

        <View style={styles.specialtiesRow}>
          {barber.specialties.slice(0, 2).map((s) => (
            <View key={s} style={[styles.specialtyTag, { backgroundColor: C.borderLight }]}>
              <Text style={[styles.specialtyText, { color: C.cardMeta }]}>{t(s)}</Text>
            </View>
          ))}
        </View>

        <View style={styles.barberMeta}>
          <Text style={[styles.barberPrice, { color: C.cardPrice }]}>
            {t("From {price} MAD", {
              price: Math.min(...barber.services.map((s) => s.price)),
            })}
          </Text>
          <View style={styles.barberMetaRight}>
            <View
              style={[
                styles.inlineStatusBadge,
                barber.isOnline ? styles.inlineStatusBadgeOnline : styles.inlineStatusBadgeOffline,
              ]}
            >
              <View
                style={[
                  styles.inlineStatusDot,
                  barber.isOnline ? styles.inlineStatusDotOnline : styles.inlineStatusDotOffline,
                ]}
              />
              <Text
                style={[
                  styles.inlineStatusText,
                  { color: barber.isOnline ? "#10B981" : "#EF4444" },
                ]}
              >
                {barber.isOnline ? t("Available") : t("Offline")}
              </Text>
            </View>
            {barber.distance && (
              <Text style={[styles.barberDistance, { color: C.cardMeta }]}>
                {barber.distance} km
              </Text>
            )}
          </View>
        </View>
      </View>

      <Pressable onPress={onToggleFav} style={styles.favBtn}>
        <Ionicons name={isFav ? "heart" : "heart-outline"} size={22} color={isFav ? C.cardPrice : C.cardMeta} />
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 24, gap: 24 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  greeting: { fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 2 },
  userName: { fontSize: 24, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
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
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  searchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  categoriesContainer: { gap: 8, paddingRight: 24 },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  categoryText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  section: { gap: 14 },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sectionTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  sectionCount: { fontSize: 13, fontFamily: "Inter_400Regular" },
  seeAll: { fontSize: 13, fontFamily: "Inter_500Medium" },
  featuredScroll: { marginHorizontal: -SCREEN_SIDE_PADDING },
  featuredScrollContent: { gap: FEATURED_CARD_GAP, paddingStart: 2, paddingEnd: 10 },
  featuredCard: {
    width: 180,
    height: 230,
    borderRadius: 20,
    overflow: "hidden",
  },
  featuredGradient: { flex: 1, padding: 16, justifyContent: "space-between" },
  favBtnFeatured: { alignSelf: "flex-end", padding: 4 },
  featuredAvatar: {
    width: 56,
    height: 56,
    borderRadius: 18,
    marginTop: -3,
    marginBottom: 8,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: "flex-start",
  },
  onlineBadge: {
    backgroundColor: "#10B98120",
  },
  offlineBadge: {
    backgroundColor: "#EF444420",
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  onlineDot: { backgroundColor: "#10B981" },
  offlineDot: { backgroundColor: "#EF4444" },
  statusText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  onlineText: { color: "#10B981" },
  offlineText: { color: "#FCA5A5" },
  featuredInfo: { gap: 3 },
  featuredName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  featuredCity: { fontSize: 12, fontFamily: "Inter_400Regular" },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 3, marginTop: 2 },
  ratingRowPressable: { alignSelf: "flex-start", borderRadius: 8, paddingHorizontal: 2, paddingVertical: 1 },
  ratingText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  reviewsText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  featuredPrice: { fontSize: 12, fontFamily: "Inter_600SemiBold", marginTop: 2 },
  barberCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  barberAvatar: {
    width: 56,
    height: 56,
    borderRadius: 18,
  },
  barberAvatarWrap: {
    width: 56,
    height: 56,
    position: "relative",
  },
  barberPresenceDot: {
    position: "absolute",
    bottom: -1,
    right: -1,
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2.5,
    borderColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.25,
    shadowRadius: 2,
    elevation: 4,
  },
  barberOnlineDot: {
    backgroundColor: "#10B981",
  },
  barberOfflineDot: {
    backgroundColor: "#9CA3AF",
  },
  barberInfo: { flex: 1, gap: 4 },
  barberNameRow: { flexDirection: "row", alignItems: "center" },
  barberName: { fontSize: 15, fontFamily: "Inter_600SemiBold", flex: 1, paddingRight: 6 },
  cornerRatingBadge: {
    position: "absolute",
    top: 10,
    right: 54,
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    backgroundColor: "#F59E0B15",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    zIndex: 2,
  },
  cornerRatingText: { fontSize: 12, color: "#F59E0B", fontFamily: "Inter_700Bold" },
  barberLocation: { fontSize: 12, fontFamily: "Inter_400Regular" },
  specialtiesRow: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  specialtyTag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  specialtyText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  barberMeta: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  barberMetaRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  barberPrice: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  barberDistance: { fontSize: 12, fontFamily: "Inter_400Regular" },
  inlineStatusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  inlineStatusBadgeOnline: {
    backgroundColor: "#10B98114",
  },
  inlineStatusBadgeOffline: {
    backgroundColor: "#EF444414",
  },
  inlineStatusDot: { width: 6, height: 6, borderRadius: 3 },
  inlineStatusDotOnline: { backgroundColor: "#10B981" },
  inlineStatusDotOffline: { backgroundColor: "#EF4444" },
  inlineStatusText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  favBtn: { padding: 8 },
  emptyState: { alignItems: "center", gap: 10, paddingVertical: 40 },
  emptyTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  emptyDesc: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
