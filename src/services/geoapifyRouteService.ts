export type GeoPoint = { latitude: number; longitude: number };

export type GeoRouteData = {
  path: GeoPoint[];
  distanceKm: number;
  durationMinutes: number;
};

const GEOAPIFY_API_KEY = process.env.EXPO_PUBLIC_GEOAPIFY_API_KEY ?? "";
const EARTH_RADIUS_KM = 6371;

function toRadians(value: number) {
  return (value * Math.PI) / 180;
}

export function getDistanceInKm(a: GeoPoint, b: GeoPoint) {
  const dLat = toRadians(b.latitude - a.latitude);
  const dLng = toRadians(b.longitude - a.longitude);
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return EARTH_RADIUS_KM * c;
}

function decodePath(
  geometry:
    | { type?: string; coordinates?: unknown[] }
    | null
    | undefined
): GeoPoint[] {
  if (!geometry || !Array.isArray(geometry.coordinates)) return [];

  if (geometry.type === "LineString") {
    return geometry.coordinates
      .map((pair) =>
        Array.isArray(pair) && pair.length >= 2
          ? { longitude: Number(pair[0]), latitude: Number(pair[1]) }
          : null
      )
      .filter(
        (point): point is GeoPoint =>
          point !== null &&
          Number.isFinite(point.latitude) &&
          Number.isFinite(point.longitude)
      );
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

function getPathDistance(path: GeoPoint[]) {
  let totalKm = 0;
  for (let i = 1; i < path.length; i += 1) {
    totalKm += getDistanceInKm(path[i - 1], path[i]);
  }
  return totalKm;
}

function estimateTravelMinutes(distanceKm: number) {
  const averageSpeedKmh = 32;
  return Math.max(1, Math.round((distanceKm / averageSpeedKmh) * 60));
}

export async function fetchGeoapifyRoute(
  start: GeoPoint,
  destination: GeoPoint
): Promise<GeoRouteData | null> {
  if (!GEOAPIFY_API_KEY) return null;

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
  const path = decodePath(feature?.geometry);
  if (path.length < 2) return null;

  const distanceMeters = Number(feature?.properties?.distance ?? 0);
  const durationSeconds = Number(feature?.properties?.time ?? 0);

  const pathDistance = getPathDistance(path);
  const distanceKm =
    Number.isFinite(distanceMeters) && distanceMeters > 0
      ? distanceMeters / 1000
      : pathDistance;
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

export async function fetchGeoapifyGeocode(
  locationText: string
): Promise<GeoPoint | null> {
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

  const coordinates = payload.features[0]?.geometry?.coordinates;
  if (!Array.isArray(coordinates) || coordinates.length < 2) return null;

  const longitude = Number(coordinates[0]);
  const latitude = Number(coordinates[1]);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;

  return { latitude, longitude };
}

export function getMapRegion(a: GeoPoint, b: GeoPoint) {
  const centerLat = (a.latitude + b.latitude) / 2;
  const centerLng = (a.longitude + b.longitude) / 2;

  return {
    latitude: centerLat,
    longitude: centerLng,
    latitudeDelta: Math.max(Math.abs(a.latitude - b.latitude) * 1.7, 0.012),
    longitudeDelta: Math.max(Math.abs(a.longitude - b.longitude) * 1.7, 0.012),
  };
}

