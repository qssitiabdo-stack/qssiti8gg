import React from "react";
import { View, ViewStyle } from "react-native";

type RegionLike = {
  latitude: number;
  longitude: number;
  latitudeDelta?: number;
  longitudeDelta?: number;
};

type MapViewProps = {
  children?: React.ReactNode;
  initialRegion?: RegionLike;
  region?: RegionLike;
  style?: ViewStyle | ViewStyle[];
};

function clampLatitude(value: number) {
  return Math.max(-85, Math.min(85, value));
}

function clampLongitude(value: number) {
  if (value < -180) return -180;
  if (value > 180) return 180;
  return value;
}

function toOsmEmbedUrl(region?: RegionLike) {
  if (!region) return null;

  const latDelta = Math.max(region.latitudeDelta ?? 0.08, 0.01);
  const lngDelta = Math.max(region.longitudeDelta ?? 0.08, 0.01);

  const left = clampLongitude(region.longitude - lngDelta / 2);
  const right = clampLongitude(region.longitude + lngDelta / 2);
  const top = clampLatitude(region.latitude + latDelta / 2);
  const bottom = clampLatitude(region.latitude - latDelta / 2);

  const bbox = `${left},${bottom},${right},${top}`;
  const marker = `${clampLatitude(region.latitude)},${clampLongitude(region.longitude)}`;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${encodeURIComponent(marker)}`;
}

function MapView({ initialRegion, region, style }: MapViewProps) {
  const activeRegion = region ?? initialRegion;
  const src = toOsmEmbedUrl(activeRegion);

  return (
    <View style={[{ backgroundColor: "#E5E7EB", overflow: "hidden" }, style]}>
      {src
        ? React.createElement("iframe", {
            title: "Map",
            src,
            loading: "lazy",
            style: {
              width: "100%",
              height: "100%",
              border: 0,
            },
          })
        : null}
    </View>
  );
}

export function Marker() {
  return null;
}

export function Polyline() {
  return null;
}

export function UrlTile() {
  return null;
}

export function Callout() {
  return null;
}

export const PROVIDER_GOOGLE = undefined;

export default MapView;
