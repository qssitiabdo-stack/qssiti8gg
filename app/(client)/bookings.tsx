import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Platform,
  ActivityIndicator,
  Modal,
  TextInput,
  KeyboardAvoidingView,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type {
  RealtimeChannel,
  RealtimePostgresChangesPayload,
} from "@supabase/realtime-js/dist/main/index";
// eslint-disable-next-line import/no-unresolved
import MapView, { Marker, Polyline, UrlTile } from "@/src/lib/mapPrimitives";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/src/context/AuthContext";
import { useBookings } from "@/src/context/BookingContext";
import { Booking, BookingStatus, Review } from "@/src/types";
import { MOCK_BARBERS, getRelativeDate, formatTime, getAvatarColor } from "@/src/data/seed";
import Colors from "@/constants/colors";
import * as Haptics from "expo-haptics";
import { AppAvatar } from "@/components/AppAvatar";
import { ActionConfirmModal } from "@/components/ActionConfirmModal";
import { useI18n } from "@/src/context/LanguageContext";
import { useAppTheme } from "@/src/context/ThemeContext";
import { useBarberCatalog } from "@/src/hooks/useBarberCatalog";
import { getSupabaseRealtimeClient } from "@/src/lib/supabase";
import {
  canUseRemoteDatabase,
  fetchReviewsForClientFromDb,
  parseReviewRowFromRealtime,
  REMOTE_REVIEWS_TABLE,
  submitBarberReviewInDb,
} from "@/src/services/supabaseDataService";
import { emitReviewSync } from "@/src/services/reviewSyncBus";
import { useAlert } from "@/src/context/AlertContext";

const TABS = ["Upcoming", "Past"];
const LIVE_SPEED_KMH = 32;
const MIN_TRAVEL_MINUTES = 4;
const GEOAPIFY_API_KEY = process.env.EXPO_PUBLIC_GEOAPIFY_API_KEY ?? "";
const GEOAPIFY_TILE_STYLE = "carto";
const LOCAL_REVIEWS_KEY = "@halaq_reviews";

type GeoPoint = { latitude: number; longitude: number };
type RouteData = {
  path: GeoPoint[];
  distanceKm: number;
  durationMinutes: number;
};

type ReviewByBarber = Record<string, Review>;

const CITY_COORDINATES = {
  casablanca: { lat: 33.5731, lng: -7.5898 },
  marrakech: { lat: 31.6295, lng: -7.9811 },
  rabat: { lat: 34.0209, lng: -6.8416 },
  fes: { lat: 34.0331, lng: -5.0003 },
} as const;

const STATUS_CONFIG: Record<BookingStatus, { label: string; color: string; bg: string }> = {
  pending: { label: "Pending", color: "#F59E0B", bg: "#F59E0B15" },
  confirmed: { label: "Confirmed", color: "#10B981", bg: "#10B98115" },
  completed: { label: "Completed", color: "#6B7280", bg: "#6B728015" },
  canceled: { label: "Canceled", color: "#EF4444", bg: "#EF444415" },
};

function toCityKey(cityLike: string) {
  const normalized = cityLike.toLowerCase();
  if (normalized.includes("casa")) return "casablanca";
  if (normalized.includes("marr")) return "marrakech";
  if (normalized.includes("rabat")) return "rabat";
  if (normalized.includes("fes") || normalized.includes("fez")) return "fes";
  return null;
}

function getBarberStartPoint(booking: Booking): GeoPoint | null {
  const barber = MOCK_BARBERS.find((b) => b.id === booking.barberId);
  const cityFromBooking = booking.barberLocation.split(",").pop()?.trim() ?? "";
  const key = toCityKey(barber?.city || cityFromBooking);
  if (!key) return null;
  const base = CITY_COORDINATES[key];
  return {
    latitude: base.lat,
    longitude: base.lng,
  };
}

function toRad(value: number) {
  return (value * Math.PI) / 180;
}

function distanceInKm(a: GeoPoint, b: GeoPoint) {
  const earthRadiusKm = 6371;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return earthRadiusKm * c;
}

function estimateTravelMinutes(distanceKm: number) {
  return Math.max(MIN_TRAVEL_MINUTES, Math.round((distanceKm / LIVE_SPEED_KMH) * 60));
}

function getMapRegion(a: GeoPoint, b: GeoPoint) {
  const centerLat = (a.latitude + b.latitude) / 2;
  const centerLng = (a.longitude + b.longitude) / 2;
  const latDelta = Math.max(Math.abs(a.latitude - b.latitude) * 1.7, 0.012);
  const lngDelta = Math.max(Math.abs(a.longitude - b.longitude) * 1.7, 0.012);
  return {
    latitude: centerLat,
    longitude: centerLng,
    latitudeDelta: latDelta,
    longitudeDelta: lngDelta,
  };
}

function getPathMetrics(path: GeoPoint[]) {
  const cumulativeKm: number[] = [0];
  let totalKm = 0;

  for (let i = 1; i < path.length; i += 1) {
    totalKm += distanceInKm(path[i - 1], path[i]);
    cumulativeKm.push(totalKm);
  }

  return { totalKm, cumulativeKm };
}

function decodeGeoapifyPath(
  geometry:
    | { type?: string; coordinates?: unknown[] }
    | null
    | undefined
): GeoPoint[] {
  if (!geometry || !Array.isArray(geometry.coordinates)) return [];

  if (geometry.type === "LineString") {
    return geometry.coordinates
      .map((pair) => (Array.isArray(pair) && pair.length >= 2 ? { longitude: Number(pair[0]), latitude: Number(pair[1]) } : null))
      .filter((p): p is GeoPoint => p !== null && Number.isFinite(p.latitude) && Number.isFinite(p.longitude));
  }

  if (geometry.type === "MultiLineString") {
    const points: GeoPoint[] = [];
    for (const line of geometry.coordinates) {
      if (!Array.isArray(line)) continue;
      for (const pair of line) {
        if (!Array.isArray(pair) || pair.length < 2) continue;
        const point = { longitude: Number(pair[0]), latitude: Number(pair[1]) };
        if (Number.isFinite(point.latitude) && Number.isFinite(point.longitude)) {
          points.push(point);
        }
      }
    }
    return points;
  }

  return [];
}

async function fetchGeoapifyGeocode(locationText: string): Promise<GeoPoint | null> {
  if (!GEOAPIFY_API_KEY) return null;
  const query = `${locationText}, Morocco`;
  const url =
    `https://api.geoapify.com/v1/geocode/search` +
    `?text=${encodeURIComponent(query)}` +
    `&limit=1&apiKey=${GEOAPIFY_API_KEY}`;

  const response = await fetch(url);
  if (!response.ok) return null;
  const payload = await response.json();
  if (!Array.isArray(payload.features) || payload.features.length === 0) return null;

  const feature = payload.features[0];
  const coordinates = feature?.geometry?.coordinates;
  if (!Array.isArray(coordinates) || coordinates.length < 2) return null;

  const lng = Number(coordinates[0]);
  const lat = Number(coordinates[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { latitude: lat, longitude: lng };
}

async function fetchGeoapifyRoute(start: GeoPoint, destination: GeoPoint): Promise<RouteData | null> {
  if (!GEOAPIFY_API_KEY) return null;

  // Geoapify routing format: lat,lon|lat,lon
  const waypoints = `${start.latitude},${start.longitude}|${destination.latitude},${destination.longitude}`;
  const url =
    `https://api.geoapify.com/v1/routing` +
    `?waypoints=${encodeURIComponent(waypoints)}` +
    `&mode=drive&apiKey=${GEOAPIFY_API_KEY}`;

  const response = await fetch(url);
  if (!response.ok) return null;
  const payload = await response.json();
  if (!Array.isArray(payload.features) || payload.features.length === 0) return null;

  const feature = payload.features[0];
  const path = decodeGeoapifyPath(feature?.geometry);
  if (path.length < 2) return null;

  const distanceMeters = Number(feature?.properties?.distance ?? 0);
  const durationSeconds = Number(feature?.properties?.time ?? 0);
  const pathMetrics = getPathMetrics(path);

  const distanceKm = Number.isFinite(distanceMeters) && distanceMeters > 0
    ? distanceMeters / 1000
    : pathMetrics.totalKm;
  const durationMinutes =
    Number.isFinite(durationSeconds) && durationSeconds > 0
      ? Math.max(1, Math.round(durationSeconds / 60))
      : estimateTravelMinutes(distanceKm);

  return {
    path,
    distanceKm,
    durationMinutes,
  };
}

function toReviewByBarber(reviews: Review[]): ReviewByBarber {
  const next: ReviewByBarber = {};
  for (const review of reviews) {
    if (!review.barberId) continue;
    next[review.barberId] = review;
  }
  return next;
}

function upsertReviewInList(current: Review[], incoming: Review) {
  const filtered = current.filter(
    (item) =>
      !(
        item.clientId === incoming.clientId && item.barberId === incoming.barberId
      )
  );
  return [incoming, ...filtered];
}

async function fetchLocalReviewsForClient(clientId: string): Promise<Review[]> {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_REVIEWS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((item): item is Review => {
        if (!item || typeof item !== "object") return false;
        const review = item as Partial<Review>;
        return (
          typeof review.id === "string" &&
          typeof review.clientId === "string" &&
          typeof review.barberId === "string" &&
          typeof review.clientName === "string" &&
          typeof review.rating === "number" &&
          typeof review.comment === "string" &&
          typeof review.createdAt === "string"
        );
      })
      .filter((review) => review.clientId === clientId);
  } catch {
    return [];
  }
}

async function saveLocalReview(input: Review) {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_REVIEWS_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    const current = Array.isArray(parsed)
      ? parsed.filter((item): item is Review => Boolean(item && typeof item === "object"))
      : [];
    const next = upsertReviewInList(current, input);
    await AsyncStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(next));
  } catch {
  }
}

export default function BookingsScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { getClientBookings, cancelBooking } = useBookings();
  const { barbers } = useBarberCatalog();
  const { colors: C } = useAppTheme();
  const { t } = useI18n();
  const { showAlert } = useAlert();
  const [activeTab, setActiveTab] = useState(0);
  const [reviewsByBarber, setReviewsByBarber] = useState<ReviewByBarber>({});
  const [selectedBookingForReview, setSelectedBookingForReview] = useState<Booking | null>(null);
  const [selectedRating, setSelectedRating] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null);
  const [isCancelingBooking, setIsCancelingBooking] = useState(false);
  const clientCoordinate = useMemo(
    () =>
      typeof user?.locationLatitude === "number" && typeof user?.locationLongitude === "number"
        ? {
            latitude: user.locationLatitude,
            longitude: user.locationLongitude,
          }
        : null,
    [user?.locationLatitude, user?.locationLongitude]
  );

  const allBookings = user ? getClientBookings(user.id) : [];
  const now = new Date().toISOString();

  const upcoming = allBookings.filter(
    (b) => (b.status === "confirmed" || b.status === "pending") && b.date >= now.split("T")[0]
  ).sort((a, b) => a.date.localeCompare(b.date));

  const past = allBookings.filter(
    (b) => b.status === "completed" || b.status === "canceled" || b.date < now.split("T")[0]
  ).sort((a, b) => b.date.localeCompare(a.date));

  const data = activeTab === 0 ? upcoming : past;
  const barberOnlineById = useMemo(
    () => new Map(barbers.map((barber) => [barber.id, barber.isOnline])),
    [barbers]
  );
  const barberAvatarById = useMemo(
    () => new Map(barbers.map((barber) => [barber.id, barber.avatar])),
    [barbers]
  );

  useEffect(() => {
    if (!user?.id) {
      setReviewsByBarber({});
      return;
    }
    const currentUserId = user.id;

    let cancelled = false;

    async function loadReviews() {
      if (canUseRemoteDatabase()) {
        const reviews = await fetchReviewsForClientFromDb(currentUserId);
        if (!cancelled) {
          setReviewsByBarber(toReviewByBarber(reviews ?? []));
        }
        return;
      }

      const reviews = await fetchLocalReviewsForClient(currentUserId);
      if (!cancelled) {
        setReviewsByBarber(toReviewByBarber(reviews));
      }
    }

    loadReviews();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id || !canUseRemoteDatabase()) return;
    const client = getSupabaseRealtimeClient();
    if (!client) return;

    const channel: RealtimeChannel = client
      .channel(`client-reviews:${user.id}:${Date.now()}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: REMOTE_REVIEWS_TABLE,
          filter: `client_id=eq.${user.id}`,
        },
        (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
          if (payload.eventType === "DELETE") {
            setReviewsByBarber((current) => {
              const next = { ...current };
              const oldBarberId =
                typeof payload.old?.barber_id === "string"
                  ? payload.old.barber_id
                  : null;
              if (oldBarberId) delete next[oldBarberId];
              return next;
            });
            return;
          }

          const parsed = parseReviewRowFromRealtime(
            (payload.new ?? {}) as Record<string, unknown>
          );
          if (!parsed?.barberId) return;
          setReviewsByBarber((current) => ({
            ...current,
            [parsed.barberId]: parsed,
          }));
        }
      )
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  }, [user?.id]);

  function handleCancel(booking: Booking) {
    setBookingToCancel(booking);
  }

  async function handleConfirmCancelBooking() {
    if (!bookingToCancel) return;
    setIsCancelingBooking(true);
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await cancelBooking(bookingToCancel.id);
      setBookingToCancel(null);
    } catch {
      showAlert({ title: t("Something went wrong"), message: t("Could not update booking. Please try again."), type: "error" });
    } finally {
      setIsCancelingBooking(false);
    }
  }

  function handleOpenReviewModal(booking: Booking, initialRating?: number) {
    const existing = reviewsByBarber[booking.barberId];
    setSelectedBookingForReview(booking);
    setSelectedRating(initialRating ?? existing?.rating ?? 0);
    setReviewComment(existing?.comment ?? "");
  }

  async function handleSubmitReview() {
    if (!user || !selectedBookingForReview) return;
    if (selectedRating < 1 || selectedRating > 5) {
      showAlert({ title: t("Invalid Rating"), message: t("Please choose a rating from 1 to 5 stars."), type: "warning" });
      return;
    }

    setIsSubmittingReview(true);
    try {
      const optimisticReview: Review = {
        id: `review-${user.id}-${selectedBookingForReview.barberId}`,
        bookingId: selectedBookingForReview.id,
        barberId: selectedBookingForReview.barberId,
        clientId: user.id,
        clientName: user.name,
        clientAvatar: user.avatar,
        rating: selectedRating,
        comment: reviewComment.trim(),
        createdAt: new Date().toISOString(),
      };
      let savedReview: Review = optimisticReview;

      if (canUseRemoteDatabase()) {
        try {
          const remoteReview = await submitBarberReviewInDb({
            bookingId: selectedBookingForReview.id,
            barberId: selectedBookingForReview.barberId,
            clientId: user.id,
            clientName: user.name,
            clientAvatar: user.avatar,
            rating: selectedRating,
            comment: reviewComment.trim(),
          });
          if (remoteReview?.bookingId) {
            savedReview = remoteReview;
          } else {
            await saveLocalReview(optimisticReview);
          }
        } catch {
          // Keep UX responsive even if remote DB fails.
          await saveLocalReview(optimisticReview);
        }
      } else {
        await saveLocalReview(optimisticReview);
      }

      setReviewsByBarber((current) => ({
        ...current,
        [selectedBookingForReview.barberId]: savedReview,
      }));
      emitReviewSync(savedReview);

      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSelectedBookingForReview(null);
      setSelectedRating(0);
      setReviewComment("");
    } catch {
      showAlert({ title: t("Error"), message: t("Could not submit your review. Please try again."), type: "error" });
    } finally {
      setIsSubmittingReview(false);
    }
  }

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
        <Text style={[styles.headerTitle, { color: C.text }]}>{t("Bookings")}</Text>

        <View style={[styles.tabBar, { backgroundColor: C.surface, borderColor: C.border }]}>
          {TABS.map((tab, i) => (
            <Pressable
              key={tab}
              onPress={() => setActiveTab(i)}
              style={[
                styles.tab,
                activeTab === i && [styles.tabActive, { backgroundColor: C.accent }],
              ]}
            >
              <Text style={[styles.tabText, { color: activeTab === i ? "#fff" : C.textSecondary }]}>
                {t(tab)}
              </Text>
              {i === 0 && upcoming.length > 0 && (
                <View style={[styles.tabBadge, { backgroundColor: C.cardSoftBadge }]}>
                  <Text style={[styles.tabBadgeText, { color: C.cardPrice }]}>{upcoming.length}</Text>
                </View>
              )}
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
            <Feather name="calendar" size={48} color={C.textTertiary} />
            <Text style={[styles.emptyTitle, { color: C.text }]}>
              {activeTab === 0 ? t("No upcoming bookings") : t("No past bookings")}
            </Text>
            <Text style={[styles.emptyDesc, { color: C.textSecondary }]}>
              {activeTab === 0
                ? t("Book a barber to get started")
                : t("Your completed bookings will appear here")}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <BookingCard
            booking={item}
            barberOnline={barberOnlineById.get(item.barberId)}
            barberAvatarUri={barberAvatarById.get(item.barberId)}
            clientReview={reviewsByBarber[item.barberId]}
            isUpcoming={activeTab === 0}
            onCancel={() => handleCancel(item)}
            onRate={(rating) => handleOpenReviewModal(item, rating)}
            clientCoordinate={clientCoordinate}
            C={C}
          />
        )}
      />

      <BookingCancelConfirmModal
        visible={Boolean(bookingToCancel)}
        booking={bookingToCancel}
        isSubmitting={isCancelingBooking}
        onKeep={() => {
          if (!isCancelingBooking) setBookingToCancel(null);
        }}
        onConfirm={handleConfirmCancelBooking}
        C={C}
      />

      <ReviewModal
        visible={Boolean(selectedBookingForReview)}
        booking={selectedBookingForReview}
        rating={selectedRating}
        comment={reviewComment}
        isSubmitting={isSubmittingReview}
        onClose={() => setSelectedBookingForReview(null)}
        onSelectRating={setSelectedRating}
        onChangeComment={setReviewComment}
        onSubmit={handleSubmitReview}
        C={C}
      />
    </View>
  );
}

function BookingCard({
  booking,
  barberOnline,
  barberAvatarUri,
  clientReview,
  isUpcoming,
  onCancel,
  onRate,
  clientCoordinate,
  C,
}: {
  booking: Booking;
  barberOnline?: boolean;
  barberAvatarUri?: string;
  clientReview?: Review;
  isUpcoming: boolean;
  onCancel: () => void;
  onRate: (rating: number) => void;
  clientCoordinate: GeoPoint | null;
  C: (typeof Colors)["light"];
}) {
  const { t } = useI18n();
  const statusCfg = STATUS_CONFIG[booking.status];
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
        <View style={styles.bookingAvatarWrap}>
          <AppAvatar
            name={booking.barberName}
            avatarUri={booking.barberAvatar ?? barberAvatarUri}
            size={48}
            borderRadius={14}
            backgroundColor={getAvatarColor(booking.barberId)}
            fontSize={16}
          />
          <View
            style={[
              styles.bookingPresenceDot,
              barberOnline ? styles.bookingPresenceOnlineDot : styles.bookingPresenceOfflineDot,
            ]}
          />
        </View>

        <View style={styles.cardInfo}>
          <Text style={[styles.barberName, { color: C.cardTitle }]}>{booking.barberName}</Text>
          <Text style={[styles.serviceName, { color: C.cardSubtitle }]}>{t(booking.serviceName)}</Text>
        </View>

        <View style={[styles.statusBadge, { backgroundColor: statusCfg.bg }]}>
          <Text style={[styles.statusText, { color: statusCfg.color }]}>{t(statusCfg.label)}</Text>
        </View>
      </View>

      <View style={[styles.divider, { backgroundColor: C.borderLight }]} />

      <View style={styles.cardDetails}>
        <View style={styles.detailItem}>
          <Ionicons name="calendar-outline" size={14} color={C.textTertiary} />
          <Text style={[styles.detailText, { color: C.cardMeta }]}>
            {getRelativeDate(booking.date)}
          </Text>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="time-outline" size={14} color={C.textTertiary} />
          <Text style={[styles.detailText, { color: C.cardMeta }]}>
            {formatTime(booking.time)}
          </Text>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="location-outline" size={14} color={C.textTertiary} />
          <Text style={[styles.detailText, { color: C.cardMeta }]} numberOfLines={1}>
            {booking.barberLocation}
          </Text>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="card-outline" size={14} color={C.textTertiary} />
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

      {isUpcoming && booking.status === "confirmed" && (
        <LiveTrackingSection
          booking={booking}
          barberAvatarUri={barberAvatarUri}
          clientCoordinate={clientCoordinate}
          C={C}
        />
      )}
      {isUpcoming && booking.status === "pending" && (
        <View style={[styles.trackingUnavailable, { backgroundColor: C.borderLight }]}>
          <Ionicons name="time-outline" size={16} color={C.textTertiary} />
          <Text style={[styles.trackingUnavailableText, { color: C.textSecondary }]}>
            {t("Waiting for barber to accept booking")}
          </Text>
        </View>
      )}

      <View style={styles.cardFooter}>
        <View>
          <Text style={[styles.durationText, { color: C.cardMeta }]}>{booking.duration} {t("min")}</Text>
          <Text style={[styles.priceText, { color: C.cardPrice }]}>{booking.totalPrice} MAD</Text>
        </View>
        {isUpcoming && booking.status !== "canceled" && (
          <Pressable
            onPress={onCancel}
            style={({ pressed }) => [styles.cancelBtn, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Text style={styles.cancelText}>{t("Cancel")}</Text>
          </Pressable>
        )}
        {!isUpcoming && booking.status === "completed" && (
          <View style={[styles.bookingStarsWrap, { backgroundColor: C.borderLight }]}>
            {[1, 2, 3, 4, 5].map((value) => {
              const isFilled = value <= (clientReview?.rating ?? 0);
              return (
                <Pressable
                  key={`${booking.id}-rating-${value}`}
                  onPress={() => onRate(value)}
                  style={({ pressed }) => [styles.bookingStarBtn, { opacity: pressed ? 0.75 : 1 }]}
                >
                  <Ionicons
                    name={isFilled ? "star" : "star-outline"}
                    size={16}
                    color={isFilled ? "#F59E0B" : C.textTertiary}
                  />
                </Pressable>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );
}

function BookingCancelConfirmModal({
  visible,
  booking,
  isSubmitting,
  onKeep,
  onConfirm,
  C,
}: {
  visible: boolean;
  booking: Booking | null;
  isSubmitting: boolean;
  onKeep: () => void;
  onConfirm: () => void;
  C: (typeof Colors)["light"];
}) {
  const { t } = useI18n();
  return (
    <ActionConfirmModal
      visible={visible}
      title={t("Cancel Booking")}
      message={
        booking
          ? t("Cancel your {serviceName} with {barberName}?", {
              serviceName: t(booking.serviceName),
              barberName: booking.barberName,
            })
          : ""
      }
      confirmLabel={t("Cancel Booking")}
      cancelLabel={t("Keep It")}
      icon="x-circle"
      tone="danger"
      isSubmitting={isSubmitting}
      onCancel={onKeep}
      onConfirm={onConfirm}
      C={C}
    />
  );
}

function LiveTrackingSection({
  booking,
  barberAvatarUri,
  clientCoordinate,
  C,
}: {
  booking: Booking;
  barberAvatarUri?: string;
  clientCoordinate: GeoPoint | null;
  C: (typeof Colors)["light"];
}) {
  const { t } = useI18n();
  const barberFallbackPoint = useMemo(() => getBarberStartPoint(booking), [booking]);
  const [barberStartPoint, setBarberStartPoint] = useState<GeoPoint | null>(barberFallbackPoint);
  const [routeData, setRouteData] = useState<RouteData | null>(null);
  const [isFetchingRoute, setIsFetchingRoute] = useState(false);
  const [isMapExpanded, setIsMapExpanded] = useState(false);

  useEffect(() => {
    setBarberStartPoint(barberFallbackPoint);
  }, [barberFallbackPoint]);

  useEffect(() => {
    if (!clientCoordinate) {
      setRouteData(null);
      return;
    }
    if (!GEOAPIFY_API_KEY) {
      setRouteData(null);
      setBarberStartPoint(barberFallbackPoint);
      return;
    }
    const clientPoint: GeoPoint = clientCoordinate;

    let cancelled = false;

    async function loadGeoapifyRoute() {
      setIsFetchingRoute(true);
      try {
        const geocodedPoint = await fetchGeoapifyGeocode(booking.barberLocation);
        if (cancelled) return;

        const resolvedStartPoint = geocodedPoint ?? barberFallbackPoint;
        setBarberStartPoint(resolvedStartPoint);

        if (!resolvedStartPoint) {
          setRouteData(null);
          return;
        }

        const route = await fetchGeoapifyRoute(resolvedStartPoint, clientPoint);
        if (cancelled) return;
        setRouteData(route);
      } catch {
        if (!cancelled) {
          setRouteData(null);
        }
      } finally {
        if (!cancelled) {
          setIsFetchingRoute(false);
        }
      }
    }

    loadGeoapifyRoute();

    return () => {
      cancelled = true;
    };
  }, [booking.barberLocation, barberFallbackPoint, clientCoordinate]);

  const clientPoint: GeoPoint | null = clientCoordinate;
  const mapStartPoint = routeData?.path[0] ?? barberStartPoint;
  const canTrack = Boolean(mapStartPoint) && Boolean(clientPoint);

  if (!canTrack || !mapStartPoint || !clientPoint) {
    return (
      <View style={[styles.trackingUnavailable, { backgroundColor: C.borderLight }]}>
        <Ionicons name="location-outline" size={16} color={C.textTertiary} />
        <Text style={[styles.trackingUnavailableText, { color: C.textSecondary }]}>
          {t("Enable location to see live tracking on the map.")}
        </Text>
      </View>
    );
  }

  const totalDistanceKm = routeData?.distanceKm ?? null;
  const travelMinutes = routeData?.durationMinutes ?? null;
  const polylineCoordinates = routeData?.path && routeData.path.length > 1 ? routeData.path : [];
  const region = getMapRegion(mapStartPoint, clientPoint);
  const isArrivingNow = totalDistanceKm !== null && totalDistanceKm <= 0.15;

  return (
    <View style={[styles.trackingCard, { borderColor: C.borderLight }]}>
      <View style={styles.trackingHeader}>
        <Text style={[styles.trackingTitle, { color: C.text }]}>{t("Barber Live Tracking")}</Text>
        <View style={[styles.trackingBadge, { backgroundColor: "#10B98115" }]}>
          <View style={styles.trackingPulseDot} />
          <Text style={styles.trackingBadgeText}>
            {isArrivingNow ? t("Arriving now") : t("Barber is on the way")}
          </Text>
        </View>
      </View>

      <View style={styles.trackingMetaRow}>
        <View style={styles.trackingMetaItem}>
          <Ionicons name="navigate-outline" size={13} color={C.textTertiary} />
          <Text style={[styles.trackingMetaText, { color: C.textSecondary }]}>
            {t("Distance left")}: {totalDistanceKm !== null ? `${totalDistanceKm.toFixed(1)} km` : "--"}
          </Text>
        </View>
        <View style={styles.trackingMetaItem}>
          <Ionicons name="time-outline" size={13} color={C.textTertiary} />
          <Text style={[styles.trackingMetaText, { color: C.textSecondary }]}>
            {t("ETA")}: {travelMinutes !== null ? `${travelMinutes} ${t("min")}` : "--"}
          </Text>
        </View>
      </View>

      {isFetchingRoute ? (
        <View style={styles.routeLoadingRow}>
          <ActivityIndicator size="small" color="#16A34A" />
          <Text style={[styles.routeLoadingText, { color: C.textSecondary }]}>
            {t("Loading route...")}
          </Text>
        </View>
      ) : null}

      {!GEOAPIFY_API_KEY ? (
        <Text style={[styles.routeWarningText, { color: C.textTertiary }]}>
          {t("Set EXPO_PUBLIC_GEOAPIFY_API_KEY to enable Geoapify route.")}
        </Text>
      ) : null}

      <View
        style={[
          styles.trackingMapWrap,
          { borderColor: C.border, height: isMapExpanded ? 320 : 180 },
        ]}
      >
        <MapView
          style={styles.trackingMap}
          initialRegion={region}
          region={region}
          mapType={Platform.OS === "android" ? "none" : "standard"}
          onPress={() => setIsMapExpanded((prev) => !prev)}
          scrollEnabled={isMapExpanded}
          zoomEnabled={isMapExpanded}
          rotateEnabled={false}
          pitchEnabled={false}
          toolbarEnabled={false}
          mapPadding={{ top: 30, right: 30, bottom: 30, left: 30 }}
        >
          {GEOAPIFY_API_KEY ? (
            <UrlTile
              urlTemplate={`https://maps.geoapify.com/v1/tile/${GEOAPIFY_TILE_STYLE}/{z}/{x}/{y}.png?&apiKey=${GEOAPIFY_API_KEY}`}
              flipY={false}
              maximumZ={20}
              tileSize={256}
              zIndex={0}
            />
          ) : null}
          {polylineCoordinates.length > 1 ? (
            <Polyline
              coordinates={polylineCoordinates}
              strokeColor="#16A34A"
              strokeWidth={4}
            />
          ) : null}
          <Marker coordinate={mapStartPoint} title={booking.barberName}>
            <View style={styles.barberMarker}>
              <AppAvatar
                name={booking.barberName}
                avatarUri={booking.barberAvatar ?? barberAvatarUri}
                size={28}
                borderRadius={14}
                backgroundColor={getAvatarColor(booking.barberId)}
                fontSize={10}
              />
            </View>
          </Marker>
          <Marker coordinate={clientPoint} title={t("Your location")}>
            <View style={styles.clientMarker}>
              <Ionicons name="home" size={13} color="#FCE7CC" />
            </View>
          </Marker>
        </MapView>
      </View>

      <Pressable
        onPress={() =>
          router.push({
            pathname: "/tracking/[bookingId]",
            params: { bookingId: booking.id },
          })
        }
        style={({ pressed }) => [
          styles.openLiveMapBtn,
          { opacity: pressed ? 0.85 : 1 },
        ]}
      >
        <Ionicons name="map-outline" size={14} color="#fff" />
        <Text style={styles.openLiveMapText}>{t("Open Live Map")}</Text>
      </Pressable>
    </View>
  );
}

function ReviewModal({
  visible,
  booking,
  rating,
  comment,
  isSubmitting,
  onClose,
  onSelectRating,
  onChangeComment,
  onSubmit,
  C,
}: {
  visible: boolean;
  booking: Booking | null;
  rating: number;
  comment: string;
  isSubmitting: boolean;
  onClose: () => void;
  onSelectRating: (value: number) => void;
  onChangeComment: (value: string) => void;
  onSubmit: () => void;
  C: (typeof Colors)["light"];
}) {
  const { t } = useI18n();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.reviewModalOverlay}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <Pressable style={styles.reviewModalBackdrop} onPress={onClose} />
        <View style={[styles.reviewModalSheet, { backgroundColor: C.surface }]}>
          <View style={[styles.reviewModalHandle, { backgroundColor: C.border }]} />
          <Text style={[styles.reviewModalTitle, { color: C.text }]}>
            {t("Rate Barber")}
          </Text>
          <Text style={[styles.reviewModalSubtitle, { color: C.textSecondary }]}>
            {booking ? `${booking.barberName} - ${t(booking.serviceName)}` : ""}
          </Text>

          <View style={styles.reviewStarsRow}>
            {[1, 2, 3, 4, 5].map((value) => (
              <Pressable
                key={value}
                onPress={() => onSelectRating(value)}
                style={({ pressed }) => [
                  styles.reviewStarButton,
                  {
                    backgroundColor:
                      value <= rating ? "#F59E0B20" : C.borderLight,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Ionicons
                  name={value <= rating ? "star" : "star-outline"}
                  size={24}
                  color={value <= rating ? "#F59E0B" : C.textTertiary}
                />
              </Pressable>
            ))}
          </View>

          <View
            style={[
              styles.reviewCommentWrap,
              { backgroundColor: C.background, borderColor: C.border },
            ]}
          >
            <TextInput
              style={[styles.reviewCommentInput, { color: C.text }]}
              placeholder={t("Optional comment")}
              placeholderTextColor={C.textTertiary}
              multiline
              value={comment}
              onChangeText={onChangeComment}
              textAlignVertical="top"
            />
          </View>

          <View style={styles.reviewActionsRow}>
            <Pressable
              onPress={onClose}
              disabled={isSubmitting}
              style={({ pressed }) => [
                styles.reviewActionSecondary,
                {
                  borderColor: C.border,
                  opacity: pressed || isSubmitting ? 0.75 : 1,
                },
              ]}
            >
              <Text style={[styles.reviewActionSecondaryText, { color: C.text }]}>
                {t("Cancel")}
              </Text>
            </Pressable>
            <Pressable
              onPress={onSubmit}
              disabled={isSubmitting}
              style={({ pressed }) => [
                styles.reviewActionPrimary, { backgroundColor: C.accent },
                { opacity: pressed || isSubmitting ? 0.8 : 1 },
              ]}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.reviewActionPrimaryText}>{t("Submit Review")}</Text>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: 16,
  },
  headerTitle: { fontSize: 26, fontFamily: "Inter_700Bold", letterSpacing: -0.3 },
  tabBar: {
    flexDirection: "row",
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
    borderRadius: 9,
  },
  tabActive: {},
  tabText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  tabBadge: {
    borderRadius: 10,
    paddingHorizontal: 5,
    paddingVertical: 1,
    minWidth: 18,
    alignItems: "center",
  },
  tabBadgeText: { fontSize: 10, fontFamily: "Inter_700Bold" },
  list: { paddingHorizontal: 20, paddingTop: 14, gap: 14 },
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
  bookingAvatarWrap: { width: 48, height: 48, position: "relative" },
  bookingPresenceDot: {
    position: "absolute",
    bottom: -1,
    right: -1,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: "#FCE7CC",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.25,
    shadowRadius: 2,
    elevation: 4,
  },
  bookingPresenceOnlineDot: { backgroundColor: "#10B981" },
  bookingPresenceOfflineDot: { backgroundColor: "#9CA3AF" },
  cardInfo: { flex: 1 },
  barberName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  serviceName: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  divider: { height: 1, marginHorizontal: 16 },
  cardDetails: { padding: 14, gap: 8 },
  detailItem: { flexDirection: "row", alignItems: "center", gap: 8 },
  detailText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },
  paymentBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  paymentBadgeText: { fontSize: 10, fontFamily: "Inter_700Bold" },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 14,
    paddingTop: 4,
  },
  durationText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  priceText: { fontSize: 16, fontFamily: "Inter_700Bold" },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#EF4444",
  },
  cancelText: { fontSize: 13, color: "#EF4444", fontFamily: "Inter_500Medium" },
  rateBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#2563EB",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  ratedBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#16A34A",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  rateBtnText: { color: "#fff", fontSize: 12, fontFamily: "Inter_600SemiBold" },
  bookingStarsWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  bookingStarBtn: {
    width: 22,
    height: 22,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  trackingCard: {
    marginHorizontal: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 10,
  },
  trackingHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  trackingTitle: { fontSize: 13, fontFamily: "Inter_700Bold" },
  trackingBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  trackingPulseDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#10B981" },
  trackingBadgeText: { color: "#10B981", fontSize: 10, fontFamily: "Inter_700Bold" },
  trackingMetaRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  trackingMetaItem: { flexDirection: "row", alignItems: "center", gap: 4, flex: 1 },
  trackingMetaText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  routeLoadingRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  routeLoadingText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  routeWarningText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  trackingMapWrap: {
    borderWidth: 1,
    borderRadius: 12,
    overflow: "hidden",
    height: 180,
  },
  trackingMap: { flex: 1 },
  barberMarker: {
    padding: 2,
    borderRadius: 16,
    backgroundColor: "#FCE7CC",
    borderWidth: 2,
    borderColor: "#16A34A",
  },
  clientMarker: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#2563EB",
    borderWidth: 2,
    borderColor: "#FCE7CC",
    alignItems: "center",
    justifyContent: "center",
  },
  openLiveMapBtn: {
    marginTop: 2,
    backgroundColor: "#2563EB",
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  openLiveMapText: { color: "#fff", fontSize: 12, fontFamily: "Inter_600SemiBold" },
  trackingUnavailable: {
    marginHorizontal: 14,
    marginBottom: 12,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  trackingUnavailableText: { fontSize: 12, fontFamily: "Inter_500Medium", flex: 1 },
  reviewModalOverlay: { flex: 1, justifyContent: "flex-end" },
  reviewModalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.45)" },
  reviewModalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 22,
    gap: 12,
  },
  reviewModalHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 2 },
  reviewModalTitle: { fontSize: 18, fontFamily: "Inter_700Bold", textAlign: "center" },
  reviewModalSubtitle: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center" },
  reviewStarsRow: { flexDirection: "row", justifyContent: "center", gap: 8 },
  reviewStarButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  reviewCommentWrap: {
    borderWidth: 1,
    borderRadius: 12,
    minHeight: 96,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  reviewCommentInput: {
    minHeight: 76,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
  },
  reviewActionsRow: { flexDirection: "row", gap: 10, marginTop: 2 },
  reviewActionSecondary: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
  },
  reviewActionSecondaryText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  reviewActionPrimary: {
    flex: 1.4,
    borderRadius: 12,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    
  },
  reviewActionPrimaryText: { color: "#fff", fontSize: 14, fontFamily: "Inter_700Bold" },
});
