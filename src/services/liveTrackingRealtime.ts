import type {
  RealtimeChannel,
  RealtimePostgresChangesPayload,
} from "@supabase/realtime-js/dist/main/index";
import {
  LIVE_TRACKING_TABLE,
  getSupabaseAuthHeaders,
  getSupabaseRealtimeClient,
  getSupabaseRestUrl,
  hasSupabaseConfig,
} from "@/src/lib/supabase";

export type LiveTrackingPoint = {
  bookingId: string;
  barberId: string;
  clientId: string;
  latitude: number;
  longitude: number;
  accuracy: number | null;
  heading: number | null;
  speed: number | null;
  updatedAt: string;
};

export type LiveTrackingUpsertInput = {
  bookingId: string;
  barberId: string;
  clientId: string;
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  heading?: number | null;
  speed?: number | null;
};

function parseRow(row: Record<string, unknown>): LiveTrackingPoint | null {
  const bookingId = String(row.booking_id ?? "");
  const barberId = String(row.barber_id ?? "");
  const clientId = String(row.client_id ?? "");
  const latitude = Number(row.latitude);
  const longitude = Number(row.longitude);
  const updatedAt = String(row.updated_at ?? new Date().toISOString());

  if (!bookingId || !barberId || !clientId) return null;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;

  return {
    bookingId,
    barberId,
    clientId,
    latitude,
    longitude,
    accuracy: row.accuracy == null ? null : Number(row.accuracy),
    heading: row.heading == null ? null : Number(row.heading),
    speed: row.speed == null ? null : Number(row.speed),
    updatedAt,
  };
}

export async function upsertLiveTrackingPoint(input: LiveTrackingUpsertInput) {
  if (!hasSupabaseConfig) return;
  const url = getSupabaseRestUrl(
    `${LIVE_TRACKING_TABLE}?on_conflict=booking_id`
  );
  const authHeaders = getSupabaseAuthHeaders();
  if (!url || !authHeaders) return;

  await fetch(url, {
    method: "POST",
    headers: {
      ...authHeaders,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify({
      booking_id: input.bookingId,
      barber_id: input.barberId,
      client_id: input.clientId,
      latitude: input.latitude,
      longitude: input.longitude,
      accuracy: input.accuracy ?? null,
      heading: input.heading ?? null,
      speed: input.speed ?? null,
      updated_at: new Date().toISOString(),
    }),
  });
}

export async function fetchLatestTrackingPoint(
  bookingId: string
): Promise<LiveTrackingPoint | null> {
  if (!hasSupabaseConfig) return null;
  const authHeaders = getSupabaseAuthHeaders();
  const query = `select=*&booking_id=eq.${encodeURIComponent(bookingId)}&limit=1`;
  const url = getSupabaseRestUrl(`${LIVE_TRACKING_TABLE}?${query}`);
  if (!authHeaders || !url) return null;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      ...authHeaders,
      Accept: "application/json",
    },
  });
  if (!response.ok) return null;

  const rows = (await response.json()) as Record<string, unknown>[];
  if (!Array.isArray(rows) || rows.length === 0) return null;
  return parseRow(rows[0]);
}

export function subscribeToBookingTracking(
  bookingId: string,
  onUpdate: (point: LiveTrackingPoint | null) => void
) {
  const client = getSupabaseRealtimeClient();
  if (!client) return () => {};

  const channelName = `barber-live:${bookingId}:${Date.now()}`;
  const channel: RealtimeChannel = client
    .channel(channelName)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: LIVE_TRACKING_TABLE,
        filter: `booking_id=eq.${bookingId}`,
      },
      (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
        if (payload.eventType === "DELETE") {
          onUpdate(null);
          return;
        }
        const row = parseRow((payload.new ?? {}) as Record<string, unknown>);
        onUpdate(row);
      }
    )
    .subscribe();

  return () => {
    client.removeChannel(channel);
  };
}

export async function clearLiveTrackingForBooking(bookingId: string) {
  if (!hasSupabaseConfig) return;
  const authHeaders = getSupabaseAuthHeaders();
  const filter = `booking_id=eq.${encodeURIComponent(bookingId)}`;
  const url = getSupabaseRestUrl(`${LIVE_TRACKING_TABLE}?${filter}`);
  if (!authHeaders || !url) return;

  await fetch(url, {
    method: "DELETE",
    headers: {
      ...authHeaders,
    },
  });
}
