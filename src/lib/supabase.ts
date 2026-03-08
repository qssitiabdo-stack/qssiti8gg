import { RealtimeClient } from "@supabase/realtime-js/dist/main/index.js";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const hasSupabaseConfig = Boolean(supabaseUrl && supabaseAnonKey);
export const LIVE_TRACKING_TABLE = "barber_live_locations";

const restBaseUrl = hasSupabaseConfig ? `${supabaseUrl}/rest/v1` : null;
const realtimeWsUrl = hasSupabaseConfig
  ? `${(supabaseUrl as string).replace(/^http/i, "ws")}/realtime/v1`
  : null;

let realtimeClientSingleton: RealtimeClient | null = null;

export function getSupabaseAuthHeaders() {
  if (!hasSupabaseConfig) return null;
  const key = supabaseAnonKey as string;
  const headers: Record<string, string> = {
    apikey: key,
  };
  // New Supabase publishable keys are not JWTs; avoid sending invalid bearer tokens.
  if (key.includes(".")) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}

export function getSupabaseRestUrl(path: string) {
  if (!restBaseUrl) return null;
  const normalizedPath = path.startsWith("/") ? path.slice(1) : path;
  return `${restBaseUrl}/${normalizedPath}`;
}

export function getSupabaseRealtimeClient() {
  if (!hasSupabaseConfig || !realtimeWsUrl) return null;
  if (realtimeClientSingleton) return realtimeClientSingleton;

  realtimeClientSingleton = new RealtimeClient(realtimeWsUrl, {
    params: { apikey: supabaseAnonKey as string },
    heartbeatIntervalMs: 15000,
  });
  realtimeClientSingleton.connect();
  return realtimeClientSingleton;
}
