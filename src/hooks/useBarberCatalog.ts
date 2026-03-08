import { useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type {
  RealtimeChannel,
  RealtimePostgresChangesPayload,
} from "@supabase/realtime-js/dist/main/index";
import { MOCK_BARBERS } from "@/src/data/seed";
import { BarberProfile, Review, Service, UserProfile } from "@/src/types";
import {
  canUseRemoteDatabase,
  fetchAllBarberReviewsFromDb,
  fetchAllServicesFromDb,
  fetchBarberProfilesFromDb,
  parseUserProfileRowFromRealtime,
  REMOTE_REVIEWS_TABLE,
  REMOTE_SERVICES_TABLE,
  REMOTE_USERS_TABLE,
} from "@/src/services/supabaseDataService";
import { subscribeReviewSync } from "@/src/services/reviewSyncBus";
import { getSupabaseRealtimeClient } from "@/src/lib/supabase";
import { useAuth } from "@/src/context/AuthContext";

type GeoPoint = { lat: number; lng: number };

const CITY_COORDINATES: Record<string, GeoPoint> = {
  casablanca: { lat: 33.5731, lng: -7.5898 },
  casa: { lat: 33.5731, lng: -7.5898 },
  "دار البيضاء": { lat: 33.5731, lng: -7.5898 },
  marrakech: { lat: 31.6295, lng: -7.9811 },
  marrakesh: { lat: 31.6295, lng: -7.9811 },
  "مراكش": { lat: 31.6295, lng: -7.9811 },
  rabat: { lat: 34.0209, lng: -6.8416 },
  "الرباط": { lat: 34.0209, lng: -6.8416 },
  fes: { lat: 34.0331, lng: -5.0003 },
  fez: { lat: 34.0331, lng: -5.0003 },
  "فاس": { lat: 34.0331, lng: -5.0003 },
};

function inferCityFromLocation(location: string) {
  const value = location.toLowerCase();
  if (value.includes("casa")) return "Casablanca";
  if (value.includes("marr")) return "Marrakech";
  if (value.includes("rabat")) return "Rabat";
  if (value.includes("fes") || value.includes("fez")) return "Fes";
  return "Casablanca";
}

function buildLocation(user: UserProfile) {
  const district = user.district?.trim();
  const city = user.city?.trim();
  if (district && city) return `${district}, ${city}`;
  if (city) return city;
  return "Casablanca";
}

function buildDefaultServices(barberId: string): Service[] {
  return [
    {
      id: `svc-${barberId}-basic`,
      barberId,
      name: "Classic Haircut",
      description: "Scissor or clipper cut, includes wash & style",
      duration: 30,
      price: 80,
    },
    {
      id: `svc-${barberId}-beard`,
      barberId,
      name: "Beard Sculpt",
      description: "Shape, line-up & oil treatment",
      duration: 25,
      price: 60,
    },
  ];
}

function mapUserToBarber(
  user: UserProfile,
  reviews: Review[],
  services: Service[]
): BarberProfile {
  const location = buildLocation(user);
  const city = user.city?.trim() || inferCityFromLocation(location);
  const reviewCountFromReviews = reviews.length;
  const ratingFromReviews =
    reviewCountFromReviews > 0
      ? Number(
          (
            reviews.reduce((sum, review) => sum + review.rating, 0) /
            reviewCountFromReviews
          ).toFixed(1)
        )
      : 0;
  const hasPersistedRating =
    typeof user.rating === "number" &&
    Number.isFinite(user.rating) &&
    user.rating > 0;
  const rating =
    hasPersistedRating
      ? (user.rating as number)
      : reviewCountFromReviews > 0
        ? ratingFromReviews
        : 4.6;
  const reviewCount =
    typeof user.reviewCount === "number" && Number.isFinite(user.reviewCount)
      ? user.reviewCount
      : reviewCountFromReviews;
  const yearsExperience =
    typeof user.yearsExperience === "number" && Number.isFinite(user.yearsExperience)
      ? user.yearsExperience
      : 5;

  return {
    id: user.id,
    userId: user.id,
    name: user.name,
    avatar: user.avatar,
    bio: user.bio || "Professional barber with years of experience.",
    location,
    city,
    rating,
    reviewCount,
    isOnline: user.isOnline ?? true,
    distance: undefined,
    latitude: user.locationLatitude,
    longitude: user.locationLongitude,
    services: services.length > 0 ? services : buildDefaultServices(user.id),
    portfolio: [],
    specialties: ["Haircut", "Beard"],
    reviews,
    yearsExperience,
    completedCuts: 0,
  };
}

function groupReviewsByBarber(reviews: Review[]) {
  const reviewsByBarber = new Map<string, Review[]>();
  for (const review of reviews) {
    const existing = reviewsByBarber.get(review.barberId);
    if (existing) {
      existing.push(review);
    } else {
      reviewsByBarber.set(review.barberId, [review]);
    }
  }
  return reviewsByBarber;
}

function groupServicesByBarber(services: Service[]) {
  const servicesByBarber = new Map<string, Service[]>();
  for (const service of services) {
    const existing = servicesByBarber.get(service.barberId);
    if (existing) {
      existing.push(service);
    } else {
      servicesByBarber.set(service.barberId, [service]);
    }
  }
  return servicesByBarber;
}

function sortReviewsByDateDesc(reviews: Review[]) {
  return [...reviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function upsertReview(current: Review[], incoming: Review) {
  const index = current.findIndex((review) => review.id === incoming.id);
  if (index === -1) return [incoming, ...current];
  const next = [...current];
  next[index] = incoming;
  return next;
}

function applyReviewOverlay(barbers: BarberProfile[], reviews: Review[]) {
  if (reviews.length === 0) return barbers;
  const reviewsByBarber = groupReviewsByBarber(reviews);

  return barbers.map((barber) => {
    const barberReviews = reviewsByBarber.get(barber.id);
    if (!barberReviews || barberReviews.length === 0) return barber;

    const mergedById = new Map<string, Review>();
    for (const review of barber.reviews) {
      mergedById.set(review.id, review);
    }
    for (const review of barberReviews) {
      mergedById.set(review.id, review);
    }

    const orderedReviews = sortReviewsByDateDesc(
      Array.from(mergedById.values())
    );
    const reviewCount = orderedReviews.length;
    const rating = Number(
      (
        orderedReviews.reduce((sum, review) => sum + review.rating, 0) /
        reviewCount
      ).toFixed(1)
    );

    return {
      ...barber,
      reviews: orderedReviews,
      reviewCount,
      rating,
    };
  });
}

function mergeBarbers(base: BarberProfile[], incoming: BarberProfile[]) {
  const byId = new Map<string, BarberProfile>();
  for (const barber of base) byId.set(barber.id, barber);
  for (const barber of incoming) byId.set(barber.id, barber);
  return Array.from(byId.values());
}

function toRadians(value: number) {
  return (value * Math.PI) / 180;
}

function haversineKm(a: GeoPoint, b: GeoPoint) {
  const earthRadiusKm = 6371;
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;

  return 2 * earthRadiusKm * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function resolveCityCoordinate(value?: string | null): GeoPoint | null {
  if (!value) return null;
  const normalized = value.toLowerCase().trim();
  const entries = Object.entries(CITY_COORDINATES);
  for (const [key, coordinate] of entries) {
    if (normalized.includes(key)) return coordinate;
  }
  return null;
}

function getUserCoordinate(user: UserProfile | null): GeoPoint | null {
  if (!user) return null;
  if (
    typeof user.locationLatitude === "number" &&
    typeof user.locationLongitude === "number"
  ) {
    return { lat: user.locationLatitude, lng: user.locationLongitude };
  }

  return resolveCityCoordinate(user.city ?? user.district ?? null);
}

function getBarberCoordinate(barber: BarberProfile): GeoPoint | null {
  if (
    typeof barber.latitude === "number" &&
    typeof barber.longitude === "number"
  ) {
    return { lat: barber.latitude, lng: barber.longitude };
  }

  return resolveCityCoordinate(barber.city || barber.location);
}

function withComputedDistance(
  barber: BarberProfile,
  userCoordinate: GeoPoint | null
): BarberProfile {
  if (!userCoordinate) return { ...barber, distance: undefined };
  const barberCoordinate = getBarberCoordinate(barber);
  if (!barberCoordinate) return { ...barber, distance: undefined };

  const distanceKm = haversineKm(userCoordinate, barberCoordinate);
  if (!Number.isFinite(distanceKm)) return { ...barber, distance: undefined };

  return { ...barber, distance: Math.max(0.1, Number(distanceKm.toFixed(1))) };
}

function upsertBarberByUser(current: BarberProfile[], user: UserProfile) {
  const incoming = mapUserToBarber(user, [], buildDefaultServices(user.id));
  const index = current.findIndex((barber) => barber.id === incoming.id);
  if (index === -1) return [incoming, ...current];

  const existing = current[index];
  const next = [...current];
  next[index] = {
    ...existing,
    id: incoming.id,
    userId: incoming.userId,
    name: incoming.name || existing.name,
    avatar: incoming.avatar ?? existing.avatar,
    bio: incoming.bio || existing.bio,
    location: incoming.location || existing.location,
    city: incoming.city || existing.city,
    rating:
      typeof incoming.rating === "number" ? incoming.rating : existing.rating,
    reviewCount:
      typeof incoming.reviewCount === "number"
        ? incoming.reviewCount
        : existing.reviewCount,
    isOnline:
      typeof incoming.isOnline === "boolean" ? incoming.isOnline : existing.isOnline,
    latitude: incoming.latitude ?? existing.latitude,
    longitude: incoming.longitude ?? existing.longitude,
    yearsExperience:
      typeof incoming.yearsExperience === "number"
        ? incoming.yearsExperience
        : existing.yearsExperience,
  };
  return next;
}

const USERS_KEY = "@halaq_users";

function isUserProfile(value: unknown): value is UserProfile {
  if (!value || typeof value !== "object") return false;
  const profile = value as Partial<UserProfile>;
  return (
    typeof profile.id === "string" &&
    typeof profile.name === "string" &&
    typeof profile.email === "string" &&
    (profile.role === "client" || profile.role === "barber")
  );
}

async function fetchLocalBarberProfiles(): Promise<UserProfile[]> {
  try {
    const raw = await AsyncStorage.getItem(USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];

    return parsed
      .map((entry) => {
        if (isUserProfile(entry)) return entry;
        if (entry && typeof entry === "object" && "profile" in entry) {
          const profile = (entry as { profile?: unknown }).profile;
          return isUserProfile(profile) ? profile : null;
        }
        return null;
      })
      .filter((profile): profile is UserProfile => Boolean(profile && profile.role === "barber"));
  } catch {
    return [];
  }
}

async function fetchRemoteCatalogSnapshot() {
  const [profiles, reviews, services] = await Promise.all([
    fetchBarberProfilesFromDb(),
    fetchAllBarberReviewsFromDb(),
    fetchAllServicesFromDb(),
  ]);
  if (!profiles) return null;

  const nextReviews = reviews ?? [];
  const nextServices = services ?? [];
  const reviewsByBarber = groupReviewsByBarber(nextReviews);
  const servicesByBarber = groupServicesByBarber(nextServices);
  const barbers = profiles.map((profile) =>
    mapUserToBarber(
      profile,
      reviewsByBarber.get(profile.id) ?? [],
      servicesByBarber.get(profile.id) ?? []
    )
  );

  return {
    barbers,
    reviews: nextReviews,
  };
}

export function useBarberCatalog() {
  const { user } = useAuth();
  const [remoteBarbers, setRemoteBarbers] = useState<BarberProfile[]>([]);
  const [remoteReviews, setRemoteReviews] = useState<Review[]>([]);
  const [liveReviews, setLiveReviews] = useState<Review[]>([]);
  const [localBarbers, setLocalBarbers] = useState<BarberProfile[]>([]);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(canUseRemoteDatabase());

  useEffect(() => {
    if (!canUseRemoteDatabase()) {
      setIsLoadingCatalog(false);
      return;
    }

    let cancelled = false;

    async function loadRemoteBarbers() {
      setIsLoadingCatalog(true);
      try {
        const snapshot = await fetchRemoteCatalogSnapshot();
        if (cancelled || !snapshot) return;
        setRemoteReviews(snapshot.reviews);
        setRemoteBarbers(snapshot.barbers);
      } catch {
      } finally {
        if (!cancelled) setIsLoadingCatalog(false);
      }
    }

    loadRemoteBarbers();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!canUseRemoteDatabase()) return;
    const client = getSupabaseRealtimeClient();
    if (!client) return;
    let disposed = false;

    async function refreshRemoteBarbers() {
      try {
        const snapshot = await fetchRemoteCatalogSnapshot();
        if (disposed || !snapshot) return;
        setRemoteReviews(snapshot.reviews);
        setRemoteBarbers(snapshot.barbers);
      } catch {
      }
    }

    const channel: RealtimeChannel = client
      .channel(`barbers-live:${Date.now()}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: REMOTE_USERS_TABLE,
        },
        (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
          if (payload.eventType === "DELETE") {
            const oldRow = (payload.old ?? {}) as Record<string, unknown>;
            const role = oldRow.role;
            const userId = typeof oldRow.id === "string" ? oldRow.id : null;
            if (!userId || role !== "barber") return;
            setRemoteBarbers((current) => current.filter((barber) => barber.id !== userId));
            return;
          }

          const user = parseUserProfileRowFromRealtime(
            (payload.new ?? {}) as Record<string, unknown>
          );
          if (user && user.role === "barber") {
            setRemoteBarbers((current) => upsertBarberByUser(current, user));
            return;
          }

          // Some realtime UPDATE payloads can be partial; refresh full dataset to avoid stale avatars.
          const newRow = (payload.new ?? {}) as Record<string, unknown>;
          const maybeRole = newRow.role;
          const maybeId = newRow.id;
          if (maybeRole === "barber" || typeof maybeId === "string") {
            refreshRemoteBarbers();
          }
        }
      )
      .subscribe();

    const reviewChannel: RealtimeChannel = client
      .channel(`barbers-reviews-live:${Date.now()}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: REMOTE_REVIEWS_TABLE,
        },
        () => {
          refreshRemoteBarbers();
        }
      )
      .subscribe();

    const serviceChannel: RealtimeChannel = client
      .channel(`barbers-services-live:${Date.now()}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: REMOTE_SERVICES_TABLE,
        },
        () => {
          refreshRemoteBarbers();
        }
      )
      .subscribe();

    return () => {
      disposed = true;
      client.removeChannel(channel);
      client.removeChannel(reviewChannel);
      client.removeChannel(serviceChannel);
    };
  }, []);

  useEffect(() => {
    if (!canUseRemoteDatabase()) return;
    let disposed = false;

    async function refreshRemoteBarbers() {
      try {
        const snapshot = await fetchRemoteCatalogSnapshot();
        if (disposed || !snapshot) return;
        setRemoteReviews(snapshot.reviews);
        setRemoteBarbers(snapshot.barbers);
      } catch {
      }
    }

    const interval = setInterval(refreshRemoteBarbers, 4000);
    refreshRemoteBarbers();

    return () => {
      disposed = true;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadLocalBarbers() {
    const profiles = await fetchLocalBarberProfiles();
    if (cancelled) return;
    setLocalBarbers(
      profiles.map((profile) => mapUserToBarber(profile, [], buildDefaultServices(profile.id)))
    );
  }

    loadLocalBarbers();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeReviewSync((review) => {
      setLiveReviews((current) => upsertReview(current, review));
    });
    return unsubscribe;
  }, []);

  const barbers = useMemo(() => {
    const merged = mergeBarbers(
      mergeBarbers(MOCK_BARBERS, localBarbers),
      remoteBarbers
    );
    const combinedReviewMap = new Map<string, Review>();
    for (const review of remoteReviews) {
      combinedReviewMap.set(review.id, review);
    }
    for (const review of liveReviews) {
      combinedReviewMap.set(review.id, review);
    }
    const mergedWithReviews = applyReviewOverlay(
      merged,
      Array.from(combinedReviewMap.values())
    );
    const userCoordinate = getUserCoordinate(user);
    return mergedWithReviews.map((barber) =>
      withComputedDistance(barber, userCoordinate)
    );
  }, [liveReviews, localBarbers, remoteBarbers, remoteReviews, user]);

  const getBarberById = useMemo(
    () => (barberId: string | undefined) =>
      barbers.find((barber) => barber.id === barberId),
    [barbers]
  );

  return {
    barbers,
    isLoadingCatalog,
    getBarberById,
  };
}
