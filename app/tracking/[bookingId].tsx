import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  ActivityIndicator,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
// eslint-disable-next-line import/no-unresolved
import MapView, { Marker, Polyline, UrlTile } from "@/src/lib/mapPrimitives";
import { AppAvatar } from "@/components/AppAvatar";
import { useAuth } from "@/src/context/AuthContext";
import { useBookings } from "@/src/context/BookingContext";
import { useI18n } from "@/src/context/LanguageContext";
import { useAppTheme } from "@/src/context/ThemeContext";
import {
  GeoPoint,
  GeoRouteData,
  fetchGeoapifyGeocode,
  fetchGeoapifyRoute,
  getMapRegion,
} from "@/src/services/geoapifyRouteService";
import {
  LiveTrackingPoint,
  fetchLatestTrackingPoint,
  subscribeToBookingTracking,
} from "@/src/services/liveTrackingRealtime";
import { hasSupabaseConfig } from "@/src/lib/supabase";
import { getAvatarColor } from "@/src/data/seed";

const GEOAPIFY_API_KEY = process.env.EXPO_PUBLIC_GEOAPIFY_API_KEY ?? "";
const GEOAPIFY_TILE_STYLE = "carto";
const DEFAULT_REGION = {
  latitude: 31.7917,
  longitude: -7.0926,
  latitudeDelta: 5.2,
  longitudeDelta: 5.2,
};

export default function CustomerTrackingScreen() {
  const insets = useSafeAreaInsets();
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const { user } = useAuth();
  const { getBookingById } = useBookings();
  const { colors: C } = useAppTheme();
  const { t } = useI18n();

  const booking = getBookingById(String(bookingId));
  const clientCoordinate: GeoPoint | null = useMemo(
    () =>
      typeof user?.locationLatitude === "number" &&
      typeof user?.locationLongitude === "number"
        ? { latitude: user.locationLatitude, longitude: user.locationLongitude }
        : null,
    [user?.locationLatitude, user?.locationLongitude]
  );

  const [barberCoordinate, setBarberCoordinate] = useState<GeoPoint | null>(null);
  const [fallbackStartCoordinate, setFallbackStartCoordinate] = useState<GeoPoint | null>(null);
  const [routeData, setRouteData] = useState<GeoRouteData | null>(null);
  const [isLoadingRoute, setIsLoadingRoute] = useState(false);
  const [lastTrackingUpdate, setLastTrackingUpdate] = useState<string | null>(null);

  useEffect(() => {
    if (!booking?.barberLocation) return;
    let cancelled = false;

    fetchGeoapifyGeocode(booking.barberLocation)
      .then((point) => {
        if (!cancelled) setFallbackStartCoordinate(point);
      })
      .catch(() => {
        if (!cancelled) setFallbackStartCoordinate(null);
      });

    return () => {
      cancelled = true;
    };
  }, [booking?.barberLocation]);

  useEffect(() => {
    if (!booking?.id || !hasSupabaseConfig) return;
    const activeBookingId = booking.id;
    let cancelled = false;

    async function loadInitialTrackingPoint() {
      const latest = await fetchLatestTrackingPoint(activeBookingId);
      if (cancelled || !latest) return;
      setBarberCoordinate({
        latitude: latest.latitude,
        longitude: latest.longitude,
      });
      setLastTrackingUpdate(latest.updatedAt);
    }

    loadInitialTrackingPoint().catch(() => {});

    const unsubscribe = subscribeToBookingTracking(activeBookingId, (point: LiveTrackingPoint | null) => {
      if (!point) {
        setBarberCoordinate(null);
        setLastTrackingUpdate(null);
        return;
      }
      setBarberCoordinate({
        latitude: point.latitude,
        longitude: point.longitude,
      });
      setLastTrackingUpdate(point.updatedAt);
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [booking?.id]);

  const routeStart = barberCoordinate ?? fallbackStartCoordinate;

  useEffect(() => {
    if (!routeStart || !clientCoordinate) {
      setRouteData(null);
      return;
    }
    if (!GEOAPIFY_API_KEY) {
      setRouteData(null);
      return;
    }

    let cancelled = false;
    setIsLoadingRoute(true);

    fetchGeoapifyRoute(routeStart, clientCoordinate)
      .then((route) => {
        if (!cancelled) setRouteData(route);
      })
      .catch(() => {
        if (!cancelled) setRouteData(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingRoute(false);
      });

    return () => {
      cancelled = true;
    };
  }, [routeStart, clientCoordinate]);

  const mapRegion = useMemo(() => {
    if (routeStart && clientCoordinate) return getMapRegion(routeStart, clientCoordinate);
    if (routeStart) {
      return {
        latitude: routeStart.latitude,
        longitude: routeStart.longitude,
        latitudeDelta: 0.04,
        longitudeDelta: 0.04,
      };
    }
    if (clientCoordinate) {
      return {
        latitude: clientCoordinate.latitude,
        longitude: clientCoordinate.longitude,
        latitudeDelta: 0.04,
        longitudeDelta: 0.04,
      };
    }
    return DEFAULT_REGION;
  }, [clientCoordinate, routeStart]);

  if (!booking) {
    return (
      <View style={[styles.emptyState, { backgroundColor: C.background }]}>
        <Text style={[styles.emptyStateTitle, { color: C.text }]}>{t("Booking not found")}</Text>
        <Pressable onPress={() => router.back()} style={[styles.backGhost, { backgroundColor: C.accent + "15" }]}>
          <Text style={[styles.backGhostText, { color: C.accent }]}>{t("Back")}</Text>
        </Pressable>
      </View>
    );
  }

  const isPending = booking.status === "pending";

  return (
    <View style={[styles.container, { backgroundColor: C.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 12,
            backgroundColor: C.surface,
            borderBottomColor: C.border,
          },
        ]}
      >
        <Pressable onPress={() => router.back()} style={styles.headerBack}>
          <Feather name="arrow-left" size={20} color={C.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: C.text }]}>{t("Barber Live Tracking")}</Text>
          <Text style={[styles.headerSubtitle, { color: C.textSecondary }]} numberOfLines={1}>
            {booking.barberName} - {booking.serviceName}
          </Text>
        </View>
      </View>

      <View style={[styles.statsCard, { backgroundColor: C.surface, borderColor: C.border }]}>
        <View style={styles.statsRow}>
          <View style={styles.metaCell}>
            <Ionicons name="navigate-outline" size={14} color={C.textTertiary} />
            <Text style={[styles.metaText, { color: C.textSecondary }]}>
              {t("Distance left")}: {routeData ? `${routeData.distanceKm.toFixed(1)} km` : "--"}
            </Text>
          </View>
          <View style={styles.metaCell}>
            <Ionicons name="time-outline" size={14} color={C.textTertiary} />
            <Text style={[styles.metaText, { color: C.textSecondary }]}>
              {t("ETA")}: {routeData ? `${routeData.durationMinutes} ${t("min")}` : "--"}
            </Text>
          </View>
        </View>

        {isPending ? (
          <Text style={[styles.infoText, { color: "#D97706" }]}>
            {t("Waiting for barber to accept booking")}
          </Text>
        ) : null}

        {!hasSupabaseConfig ? (
          <Text style={[styles.infoText, { color: C.textTertiary }]}>
            {t("Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to enable live tracking.")}
          </Text>
        ) : null}

        {!GEOAPIFY_API_KEY ? (
          <Text style={[styles.infoText, { color: C.textTertiary }]}>
            {t("Set EXPO_PUBLIC_GEOAPIFY_API_KEY to enable Geoapify route.")}
          </Text>
        ) : null}

        {booking.status === "confirmed" && !barberCoordinate ? (
          <Text style={[styles.infoText, { color: C.textSecondary }]}>
            {t("Waiting for barber live location...")}
          </Text>
        ) : null}

        {lastTrackingUpdate ? (
          <Text style={[styles.updatedAtText, { color: C.textTertiary }]}>
            {t("Updated")}: {new Date(lastTrackingUpdate).toLocaleTimeString()}
          </Text>
        ) : null}
      </View>

      <View style={[styles.mapWrap, { borderColor: C.border }]}>
        <MapView
          style={styles.map}
          mapType={Platform.OS === "android" ? "none" : "standard"}
          initialRegion={mapRegion}
          region={mapRegion}
          showsCompass={false}
          toolbarEnabled={false}
          pitchEnabled={false}
          rotateEnabled={false}
          mapPadding={{ top: 30, right: 30, bottom: 30, left: 30 }}
        >
          {GEOAPIFY_API_KEY ? (
            <UrlTile
              urlTemplate={`https://maps.geoapify.com/v1/tile/${GEOAPIFY_TILE_STYLE}/{z}/{x}/{y}.png?&apiKey=${GEOAPIFY_API_KEY}`}
              flipY={false}
              maximumZ={20}
              tileSize={256}
            />
          ) : null}

          {routeData?.path?.length ? (
            <Polyline coordinates={routeData.path} strokeColor="#16A34A" strokeWidth={4} />
          ) : null}

          {routeStart ? (
            <Marker coordinate={routeStart} title={booking.barberName}>
              <View style={styles.barberMarker}>
                <AppAvatar
                  name={booking.barberName}
                  avatarUri={booking.barberAvatar}
                  size={32}
                  borderRadius={16}
                  backgroundColor={getAvatarColor(booking.barberId)}
                  fontSize={11}
                />
              </View>
            </Marker>
          ) : null}

          {clientCoordinate ? (
            <Marker coordinate={clientCoordinate} title={t("Your location")}>
              <View style={styles.clientMarker}>
                <Ionicons name="home" size={13} color="#fff" />
              </View>
            </Marker>
          ) : null}
        </MapView>

        {isLoadingRoute ? (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator color="#16A34A" />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerBack: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
  },
  headerTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  headerSubtitle: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  statsCard: {
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  metaCell: { flexDirection: "row", alignItems: "center", gap: 6, flex: 1 },
  metaText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  infoText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  updatedAtText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  mapWrap: {
    margin: 16,
    marginTop: 10,
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
    flex: 1,
  },
  map: { flex: 1 },
  barberMarker: {
    padding: 2,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: "#16A34A",
    backgroundColor: "#fff",
  },
  clientMarker: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#2563EB",
    borderWidth: 2,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  loadingOverlay: {
    position: "absolute",
    top: 10,
    right: 10,
    backgroundColor: "rgba(255,255,255,0.9)",
    borderRadius: 20,
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    paddingHorizontal: 20,
  },
  emptyStateTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  backGhost: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  backGhostText: { fontFamily: "Inter_600SemiBold", fontSize: 13 },
});
