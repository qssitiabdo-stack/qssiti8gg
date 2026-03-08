import * as Location from "expo-location";
import { LiveTrackingUpsertInput, clearLiveTrackingForBooking, upsertLiveTrackingPoint } from "@/src/services/liveTrackingRealtime";

type TrackingTarget = {
  bookingId: string;
  barberId: string;
  clientId: string;
};

const trackedBookings = new Map<string, TrackingTarget>();

let locationSubscription: Location.LocationSubscription | null = null;
let isStartingWatcher = false;
let lastBroadcastAt = 0;

function toPayload(
  coords: Location.LocationObjectCoords,
  target: TrackingTarget
): LiveTrackingUpsertInput {
  return {
    bookingId: target.bookingId,
    barberId: target.barberId,
    clientId: target.clientId,
    latitude: coords.latitude,
    longitude: coords.longitude,
    accuracy: coords.accuracy ?? null,
    heading: coords.heading ?? null,
    speed: coords.speed ?? null,
  };
}

async function broadcastLocation(position: Location.LocationObject) {
  if (trackedBookings.size === 0) return;

  const now = Date.now();
  if (now - lastBroadcastAt < 3500) return;
  lastBroadcastAt = now;

  const updates = Array.from(trackedBookings.values()).map((target) =>
    upsertLiveTrackingPoint(toPayload(position.coords, target))
  );
  await Promise.all(updates);
}

async function ensureWatcherRunning() {
  if (locationSubscription || isStartingWatcher) return;
  isStartingWatcher = true;

  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.status !== "granted") return;

    locationSubscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.Balanced,
        timeInterval: 5000,
        distanceInterval: 12,
      },
      (position) => {
        broadcastLocation(position).catch(() => {});
      }
    );
  } finally {
    isStartingWatcher = false;
  }
}

async function sendSingleCurrentLocation(target: TrackingTarget) {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== "granted") return;

  let position: Location.LocationObject | null = null;
  try {
    position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
  } catch {
    position = await Location.getLastKnownPositionAsync({});
  }
  if (!position) return;

  await upsertLiveTrackingPoint(toPayload(position.coords, target));
}

export async function startBarberTrackingForBooking(target: TrackingTarget) {
  trackedBookings.set(target.bookingId, target);
  await ensureWatcherRunning();
  await sendSingleCurrentLocation(target);
}

export async function stopBarberTrackingForBooking(
  bookingId: string,
  options?: { clearRemote?: boolean }
) {
  trackedBookings.delete(bookingId);

  if (options?.clearRemote) {
    await clearLiveTrackingForBooking(bookingId);
  }

  if (trackedBookings.size === 0 && locationSubscription) {
    locationSubscription.remove();
    locationSubscription = null;
  }
}

export async function stopAllBarberTracking(options?: { clearRemote?: boolean }) {
  const bookingIds = Array.from(trackedBookings.keys());
  trackedBookings.clear();

  if (locationSubscription) {
    locationSubscription.remove();
    locationSubscription = null;
  }

  if (options?.clearRemote) {
    await Promise.all(bookingIds.map((bookingId) => clearLiveTrackingForBooking(bookingId)));
  }
}

