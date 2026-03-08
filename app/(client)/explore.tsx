import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  ScrollView,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
// eslint-disable-next-line import/no-unresolved
import MapView, { Callout, Marker, PROVIDER_GOOGLE } from "@/src/lib/mapPrimitives";
import * as Location from "expo-location";
import { useBookings } from "@/src/context/BookingContext";
import { getAvatarColor } from "@/src/data/seed";
import { BarberProfile } from "@/src/types";
import Colors from "@/constants/colors";
import { AppAvatar } from "@/components/AppAvatar";
import { useI18n } from "@/src/context/LanguageContext";
import { useAppTheme } from "@/src/context/ThemeContext";
import { useBarberCatalog } from "@/src/hooks/useBarberCatalog";

const FILTERS = ["All", "Top Rated", "Nearby", "Available", "Low Price"];
const CITIES = ["All Cities", "Casablanca", "Marrakech", "Rabat", "Fes"];
const USER_LOCATION_ZOOM = 17;
const CITY_ZOOM = 13;
const COUNTRY_ZOOM = 6;
const USER_REGION_DELTA = 0.015;
const CITY_REGION_DELTA = 0.2;
const COUNTRY_REGION_DELTA = 7;

type CityKey = "allcities" | "casablanca" | "marrakech" | "rabat" | "fes";
type MapCoordinate = { lat: number; lng: number };

const CITY_COORDINATES: Record<CityKey, MapCoordinate> = {
  allcities: { lat: 31.7917, lng: -7.0926 },
  casablanca: { lat: 33.5731, lng: -7.5898 },
  marrakech: { lat: 31.6295, lng: -7.9811 },
  rabat: { lat: 34.0209, lng: -6.8416 },
  fes: { lat: 34.0331, lng: -5.0003 },
};

const CITY_KEY_ORDER: Exclude<CityKey, "allcities">[] = [
  "casablanca",
  "marrakech",
  "rabat",
  "fes",
];

const CITY_ALIASES: Record<Exclude<CityKey, "allcities">, string[]> = {
  casablanca: ["casablanca", "casa", "dar el beida", "dar elbeida", "الدار البيضاء"],
  marrakech: ["marrakech", "marrakesh", "marrakesch", "souihla", "souihla", "مراكش", "سويهلة"],
  rabat: ["rabat", "الرباط"],
  fes: ["fes", "fez", "فاس"],
};

const INDRIVE_MAP_STYLE = [
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  { featureType: "administrative", elementType: "labels", stylers: [{ saturation: -20 }] },
  { featureType: "road", elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { featureType: "water", stylers: [{ color: "#cfe8ff" }] },
];

function toCityKey(value?: string | null): CityKey {
  if (!value) return "allcities";
  const normalized = value.toLowerCase().trim();

  for (const cityKey of CITY_KEY_ORDER) {
    if (CITY_ALIASES[cityKey].some((alias) => normalized.includes(alias))) {
      return cityKey;
    }
  }
  return "allcities";
}

function getNearestCityKey(lat: number, lng: number): CityKey {
  let nearest: CityKey = "allcities";
  let minDistanceSq = Number.POSITIVE_INFINITY;

  for (const cityKey of CITY_KEY_ORDER) {
    const cityCoord = CITY_COORDINATES[cityKey];
    const dLat = lat - cityCoord.lat;
    const dLng = lng - cityCoord.lng;
    const distanceSq = dLat * dLat + dLng * dLng;
    if (distanceSq < minDistanceSq) {
      minDistanceSq = distanceSq;
      nearest = cityKey;
    }
  }

  return nearest;
}

function resolveBarberCityKey(barber: BarberProfile): CityKey {
  const byCityName = toCityKey(barber.city);
  if (byCityName !== "allcities") return byCityName;

  if (typeof barber.latitude === "number" && typeof barber.longitude === "number") {
    return getNearestCityKey(barber.latitude, barber.longitude);
  }

  return "allcities";
}

function getMarkerOffset(seedSource: string) {
  const seed = seedSource.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const latOffset = ((seed % 11) - 5) * 0.0021;
  const lngOffset = (((Math.floor(seed / 11)) % 11) - 5) * 0.0021;
  return { latOffset, lngOffset };
}

export default function ExploreScreen() {
  const insets = useSafeAreaInsets();
  const { isFavorite, toggleFavorite } = useBookings();
  const { barbers: allBarbers } = useBarberCatalog();
  const { colors: C } = useAppTheme();
  const { t } = useI18n();
  const mapRef = useRef<any>(null);
  const [filter, setFilter] = useState("All");
  const [city, setCity] = useState("All Cities");
  const [userLocation, setUserLocation] = useState<MapCoordinate | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [selectedBarberId, setSelectedBarberId] = useState<string | null>(null);

  const selectedCityKey = useMemo(() => toCityKey(city), [city]);

  async function handleDetectLocation() {
    setIsLocating(true);
    setLocationError(null);

    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        setLocationError(t("Location permission denied"));
        setUserLocation(null);
        return;
      }

      const currentPosition = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      setUserLocation({
        lat: currentPosition.coords.latitude,
        lng: currentPosition.coords.longitude,
      });
      setSelectedBarberId(null);
    } catch {
      setLocationError(t("Unable to detect your location"));
      setUserLocation(null);
    } finally {
      setIsLocating(false);
    }
  }

  const filtered = allBarbers.filter((b) => {
    const barberCityKey = resolveBarberCityKey(b);
    const matchCity =
      selectedCityKey === "allcities" || barberCityKey === selectedCityKey;
    const matchFilter =
      filter === "All" ||
      (filter === "Top Rated" && b.rating >= 4.7) ||
      (filter === "Nearby" && (b.distance || 0) <= 2) ||
      (filter === "Available" && b.isOnline) ||
      (filter === "Low Price" &&
        Math.min(...b.services.map((s) => s.price)) <= 80);

    return matchCity && matchFilter;
  });

  const mapCenter = useMemo(() => {
    if (userLocation) return userLocation;
    return CITY_COORDINATES[selectedCityKey];
  }, [selectedCityKey, userLocation]);

  const mapZoom = useMemo(() => {
    return userLocation
      ? USER_LOCATION_ZOOM
      : (selectedCityKey === "allcities" ? COUNTRY_ZOOM : CITY_ZOOM);
  }, [selectedCityKey, userLocation]);

  const googleMapsSrc = useMemo(() => {
    const lat = mapCenter.lat.toFixed(6);
    const lng = mapCenter.lng.toFixed(6);
    return `https://www.google.com/maps?q=${lat},${lng}&z=${mapZoom}&output=embed`;
  }, [mapCenter, mapZoom]);

  const mapRegion = useMemo(() => {
    const delta = userLocation
      ? USER_REGION_DELTA
      : (selectedCityKey === "allcities" ? COUNTRY_REGION_DELTA : CITY_REGION_DELTA);

    return {
      latitude: mapCenter.lat,
      longitude: mapCenter.lng,
      latitudeDelta: delta,
      longitudeDelta: delta,
    };
  }, [mapCenter, selectedCityKey, userLocation]);
  const mapOverlayPadding = useMemo(
    () => ({
      top: 190,
      right: 12,
      bottom: 210 + insets.bottom,
      left: 12,
    }),
    [insets.bottom]
  );

  useEffect(() => {
    if (Platform.OS === "web") return;
    if (!mapRef.current?.animateToRegion) return;

    mapRef.current.animateToRegion(mapRegion, 420);
  }, [mapRegion]);

  const barberMarkers = useMemo(() => {
    return filtered.map((barber) => {
      const baseCoordinate = CITY_COORDINATES[resolveBarberCityKey(barber)];
      const { latOffset, lngOffset } = getMarkerOffset(barber.id);
      const hasExactPosition =
        typeof barber.latitude === "number" && typeof barber.longitude === "number";

      return {
        id: barber.id,
        name: barber.name,
        city: barber.city,
        rating: barber.rating,
        avatar: barber.avatar,
        isOnline: barber.isOnline,
        coordinate: {
          latitude: hasExactPosition ? (barber.latitude as number) : baseCoordinate.lat + latOffset,
          longitude: hasExactPosition ? (barber.longitude as number) : baseCoordinate.lng + lngOffset,
        },
      };
    });
  }, [filtered]);

  const selectedBarber = useMemo(() => {
    if (!selectedBarberId) return null;
    return filtered.find((barber) => barber.id === selectedBarberId) ?? null;
  }, [filtered, selectedBarberId]);

  useEffect(() => {
    if (selectedBarberId && !selectedBarber) {
      setSelectedBarberId(null);
    }
  }, [selectedBarber, selectedBarberId]);

  return (
    <View style={[styles.container, { backgroundColor: C.background }]}>
      <View style={styles.mapSection}>
        <View style={[styles.mapCard, { backgroundColor: C.surface, borderColor: C.border }]}>
          {Platform.OS === "web"
            ? React.createElement("iframe", {
                title: "Google Maps",
                src: googleMapsSrc,
                loading: "lazy",
                referrerPolicy: "no-referrer-when-downgrade",
                style: { width: "100%", height: "100%", border: "0" },
              })
            : (
              <MapView
                ref={mapRef}
                provider={Platform.OS === "android" ? PROVIDER_GOOGLE : undefined}
                style={styles.nativeMap}
                initialRegion={mapRegion}
                customMapStyle={INDRIVE_MAP_STYLE}
                showsUserLocation={Boolean(userLocation)}
                showsMyLocationButton={false}
                rotateEnabled={false}
                pitchEnabled={false}
                toolbarEnabled={false}
                mapPadding={mapOverlayPadding}
              >
                {barberMarkers.map((marker) => (
                  <Marker
                    key={marker.id}
                    coordinate={marker.coordinate}
                    title={marker.name}
                    description={`${marker.city} • ${t("Rating")} ${marker.rating.toFixed(1)}`}
                    anchor={{ x: 0.5, y: 1 }}
                    onPress={() => setSelectedBarberId(marker.id)}
                  >
                    <View collapsable={false} style={styles.profilePinWrap}>
                      <View
                        style={[
                          styles.profilePinAvatarFrame,
                          {
                            borderColor: selectedBarberId === marker.id ? "#F59E0B" : C.cardSoftBadge,
                          },
                        ]}
                      >
                        <AppAvatar
                          name={marker.name}
                          avatarUri={marker.avatar}
                          size={36}
                          borderRadius={18}
                          backgroundColor={getAvatarColor(marker.id)}
                          fontSize={13}
                        />
                        {marker.isOnline && <View style={styles.profilePinOnlineDot} />}
                      </View>
                      <View
                        style={[
                          styles.profilePinPointer,
                          { backgroundColor: selectedBarberId === marker.id ? "#F59E0B" : C.cardSoftBadge },
                        ]}
                      />
                    </View>
                    <Callout tooltip onPress={() => setSelectedBarberId(marker.id)}>
                      <View style={styles.pinCalloutWrap}>
                        <View
                          style={[
                            styles.pinCalloutCard,
                            {
                              backgroundColor: C.surface,
                              borderColor: C.cardSoftBorder,
                            },
                          ]}
                        >
                          <Text style={[styles.pinCalloutName, { color: C.cardTitle }]} numberOfLines={1}>
                            {marker.name}
                          </Text>
                          <View style={styles.pinCalloutMeta}>
                            <View style={styles.pinCalloutMetaItem}>
                              <Ionicons name="location-outline" size={11} color={C.cardMeta} />
                              <Text style={[styles.pinCalloutMetaText, { color: C.cardSubtitle }]} numberOfLines={1}>
                                {t(marker.city)}
                              </Text>
                            </View>
                            <View
                              style={[
                                styles.pinCalloutRating,
                                { backgroundColor: C.cardSoftBadge, borderColor: C.cardSoftBorder },
                              ]}
                            >
                              <Ionicons name="star" size={11} color="#F59E0B" />
                              <Text style={[styles.pinCalloutRatingText, { color: C.star }]}>
                                {marker.rating.toFixed(1)}
                              </Text>
                            </View>
                          </View>
                        </View>
                        <View
                          style={[
                            styles.pinCalloutPointer,
                            {
                              backgroundColor: C.surface,
                              borderColor: C.cardSoftBorder,
                            },
                          ]}
                        />
                      </View>
                    </Callout>
                  </Marker>
                ))}
                {userLocation && (
                  <Marker
                    coordinate={{ latitude: userLocation.lat, longitude: userLocation.lng }}
                    title={t("My location")}
                    pinColor="#2563EB"
                  />
                )}
              </MapView>
            )}
        </View>
      </View>

      <View
        style={[
          styles.topCard,
          {
            top: insets.top + 4,
            backgroundColor: C.background,
            borderColor: C.border,
          },
        ]}
      >
        <View style={styles.headerTopRow}>
          <Text style={[styles.headerTitle, { color: C.text }]}>{t("Explore")}</Text>
          <View style={[styles.smallBadge, { backgroundColor: C.surface, borderColor: C.border }]}>
            <Ionicons name="map-outline" size={11} color={C.textSecondary} />
            <Text style={[styles.smallBadgeText, { color: C.textSecondary }]}>{t(city)}</Text>
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollFilters}
        >
          {FILTERS.map((f) => (
            <Pressable
              key={f}
              onPress={() => {
                setFilter(f);
                setSelectedBarberId(null);
              }}
              style={[
                styles.filterChip,
                {
                  backgroundColor: filter === f ? "#16A34A" : C.surface,
                  borderColor: filter === f ? "#16A34A" : C.border,
                },
              ]}
            >
              <Text style={[styles.filterText, { color: filter === f ? "#fff" : C.textSecondary }]}>
                {t(f)}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollFilters}
        >
          {CITIES.map((c) => (
            <Pressable
              key={c}
              onPress={() => {
                setCity(c);
                setUserLocation(null);
                setSelectedBarberId(null);
              }}
              style={[
                styles.cityChip,
                {
                  backgroundColor: city === c ? C.cardSubtitle : C.surface,
                  borderColor: city === c ? C.cardSubtitle : C.border,
                },
              ]}
            >
              {c !== "All Cities" && (
                <Ionicons
                  name="location-outline"
                  size={10}
                  color={city === c ? C.cardSoftBadge : C.cardMeta}
                />
              )}
              <Text style={[styles.cityText, { color: city === c ? C.cardSoftBadge : C.cardSubtitle }]}>
                {t(c)}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {locationError && (
          <Text style={styles.locationErrorText}>{locationError}</Text>
        )}
      </View>

      <Pressable
        onPress={handleDetectLocation}
        disabled={isLocating}
        style={[
          styles.locateFab,
          {
            top: insets.top + 180,
            backgroundColor: C.background,
            borderColor: C.border,
            opacity: isLocating ? 0.6 : 1,
          },
        ]}
      >
        <Ionicons
          name={isLocating ? "time-outline" : "locate"}
          size={20}
          color={userLocation ? "#16A34A" : C.text}
        />
      </Pressable>

      <View
        style={[
          styles.bottomCard,
          selectedBarber ? styles.bottomCardSelected : null,
          {
            backgroundColor: C.background,
            borderColor: C.border,
            bottom: 92 + insets.bottom,
          },
        ]}
      >
        {selectedBarber ? (
          <MapBarberListCard
            barber={selectedBarber}
            isFav={isFavorite(selectedBarber.id)}
            onToggleFav={() => toggleFavorite(selectedBarber.id)}
            C={C}
          />
        ) : (
          <>
            <Text style={[styles.bottomTitle, { color: C.text }]}>
              {t("{count} barbers nearby", { count: filtered.length })}
            </Text>
            <Text style={[styles.bottomSub, { color: C.textSecondary }]}>
              {userLocation ? t("Map centered on your live location") : t("Tap the location button for live tracking")}
            </Text>
          </>
        )}
      </View>
    </View>
  );
}

function MapBarberListCard({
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
      style={({ pressed }) => [styles.mapBarberCard, { backgroundColor: C.surface, opacity: pressed ? 0.96 : 1 }]}
    >
      <View style={styles.mapBarberAvatarWrap}>
        <AppAvatar
          name={barber.name}
          avatarUri={barber.avatar}
          size={56}
          borderRadius={18}
          backgroundColor={getAvatarColor(barber.id)}
          style={styles.mapBarberAvatar}
          fontSize={18}
        />
        {barber.isOnline && <View style={styles.mapBarberOnlineDot} />}
      </View>
      <Pressable
        onPress={(event) => {
          event.stopPropagation?.();
          openBarberReviews();
        }}
        style={({ pressed }) => [styles.mapCornerRatingBadge, { opacity: pressed ? 0.85 : 1 }]}
      >
        <Ionicons name="star" size={11} color="#F59E0B" />
        <Text style={[styles.mapCornerRatingText, { color: C.star }]}>{barber.rating.toFixed(1)}</Text>
      </Pressable>

      <View style={styles.mapBarberInfo}>
        <View style={styles.mapBarberNameRow}>
          <Text style={[styles.mapBarberName, { color: C.cardTitle }]} numberOfLines={1}>{barber.name}</Text>
        </View>

        <Text style={[styles.mapBarberLocation, { color: C.cardSubtitle }]} numberOfLines={1}>
          <Ionicons name="location-outline" size={12} color={C.cardMeta} /> {barber.location}
        </Text>

        <View style={styles.mapSpecialtiesRow}>
          {barber.specialties.slice(0, 2).map((s) => (
            <View key={s} style={[styles.mapSpecialtyTag, { backgroundColor: C.borderLight }]}>
              <Text style={[styles.mapSpecialtyText, { color: C.cardMeta }]}>{t(s)}</Text>
            </View>
          ))}
        </View>

        <View style={styles.mapBarberMeta}>
          <Text style={[styles.mapBarberPrice, { color: C.cardPrice }]}>
            {t("From {price} MAD", {
              price: Math.min(...barber.services.map((s) => s.price)),
            })}
          </Text>
          {barber.distance && (
            <Text style={[styles.mapBarberDistance, { color: C.cardMeta }]}>
              {barber.distance} km
            </Text>
          )}
        </View>
      </View>

      <Pressable onPress={onToggleFav} style={styles.mapFavBtn}>
        <Ionicons name={isFav ? "heart" : "heart-outline"} size={22} color={isFav ? C.cardPrice : C.cardMeta} />
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topCard: {
    position: "absolute",
    left: 8,
    right: 8,
    zIndex: 20,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 6,
    borderWidth: 1,
    borderRadius: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  headerTitle: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.2,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  smallBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 99,
    borderWidth: 1,
  },
  smallBadgeText: {
    fontSize: 9,
    fontFamily: "Inter_500Medium",
  },
  scrollFilters: { gap: 6, paddingRight: 4 },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  cityChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  cityText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  locationErrorText: {
    color: "#EF4444",
    fontSize: 10,
    fontFamily: "Inter_500Medium",
  },
  locateFab: {
    position: "absolute",
    right: 12,
    zIndex: 30,
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 5,
  },
  bottomCard: {
    position: "absolute",
    left: 12,
    right: 12,
    zIndex: 25,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  bottomTitle: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
  },
  bottomSub: {
    marginTop: 2,
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  bottomCardSelected: {
    paddingHorizontal: 0,
    paddingVertical: 0,
    borderWidth: 0,
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  mapBarberCard: {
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
  mapBarberAvatar: {
    width: 56,
    height: 56,
    borderRadius: 18,
  },
  mapBarberAvatarWrap: {
    width: 56,
    height: 56,
    position: "relative",
  },
  mapBarberOnlineDot: {
    position: "absolute",
    bottom: -1,
    right: -1,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#10B981",
    borderWidth: 2.5,
    borderColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.25,
    shadowRadius: 2,
    elevation: 4,
  },
  mapBarberInfo: { flex: 1, gap: 4 },
  mapBarberNameRow: { flexDirection: "row", alignItems: "center" },
  mapBarberName: { fontSize: 15, fontFamily: "Inter_600SemiBold", flex: 1, paddingRight: 6 },
  mapCornerRatingBadge: {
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
  mapCornerRatingText: { fontSize: 12, fontFamily: "Inter_700Bold" },
  mapBarberLocation: { fontSize: 12, fontFamily: "Inter_400Regular" },
  mapSpecialtiesRow: {
    flexDirection: "row",
    gap: 6,
    flexWrap: "wrap",
  },
  mapSpecialtyTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  mapSpecialtyText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  mapBarberMeta: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  mapBarberPrice: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  mapBarberDistance: { fontSize: 12, fontFamily: "Inter_400Regular" },
  mapFavBtn: { padding: 8 },
  profilePinWrap: {
    width: 46,
    height: 58,
    alignItems: "center",
    justifyContent: "flex-start",
    overflow: "visible",
  },
  profilePinAvatarFrame: {
    borderWidth: 2,
    borderRadius: 24,
    padding: 2,
    marginTop: 2,
    marginBottom: 8,
    position: "relative",
    overflow: "visible",
    backgroundColor: "#FCE7CC",
    shadowColor: "#1A1A2E",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  profilePinOnlineDot: {
    position: "absolute",
    bottom: -1,
    right: -1,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#10B981",
    borderWidth: 2,
    borderColor: "#FCE7CC",
    zIndex: 3,
    elevation: 3,
  },
  profilePinPointer: {
    position: "absolute",
    bottom: 3,
    width: 12,
    height: 12,
    borderRadius: 2,
    transform: [{ rotate: "45deg" }],
  },
  pinCalloutWrap: {
    alignItems: "center",
    maxWidth: 220,
  },
  pinCalloutCard: {
    minWidth: 150,
    maxWidth: 220,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 7,
    elevation: 4,
  },
  pinCalloutName: {
    fontSize: 13,
    fontFamily: "Inter_700Bold",
    marginBottom: 5,
  },
  pinCalloutMeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  pinCalloutMetaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flex: 1,
  },
  pinCalloutMetaText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    flexShrink: 1,
  },
  pinCalloutRating: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  pinCalloutRatingText: {
    fontSize: 11,
    fontFamily: "Inter_700Bold",
  },
  pinCalloutPointer: {
    width: 12,
    height: 12,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    transform: [{ rotate: "225deg" }],
    marginTop: -7,
  },
  mapSection: { flex: 1, paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0 },
  mapCard: {
    flex: 1,
    borderRadius: 0,
    borderWidth: 0,
    overflow: "hidden",
  },
  nativeMap: { flex: 1, backgroundColor: "transparent" },
});
