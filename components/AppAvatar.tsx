import React, { useEffect, useState } from "react";
import { StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from "react-native";
import { Image } from "expo-image";
import { getInitials } from "@/src/data/seed";

interface AppAvatarProps {
  name: string;
  avatarUri?: string;
  size: number;
  borderRadius?: number;
  backgroundColor: string;
  fontSize?: number;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  children?: React.ReactNode;
}

export function AppAvatar({
  name,
  avatarUri,
  size,
  borderRadius,
  backgroundColor,
  fontSize = 16,
  style,
  textStyle,
  children,
}: AppAvatarProps) {
  const [showFallback, setShowFallback] = useState(!avatarUri);
  const resolvedAvatarUri = avatarUri?.trim();

  useEffect(() => {
    setShowFallback(!resolvedAvatarUri);
  }, [resolvedAvatarUri]);

  return (
    <View
      style={[
        styles.base,
        {
          width: size,
          height: size,
          borderRadius: borderRadius ?? Math.round(size / 2),
          backgroundColor,
        },
        style,
      ]}
    >
      {resolvedAvatarUri && !showFallback ? (
        <Image
          source={resolvedAvatarUri}
          style={StyleSheet.absoluteFillObject}
          contentFit="cover"
          transition={100}
          onError={() => setShowFallback(true)}
        />
      ) : (
        <Text style={[styles.text, { fontSize }, textStyle]}>{getInitials(name || "U")}</Text>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  text: {
    color: "#fff",
    fontFamily: "Inter_700Bold",
  },
});
