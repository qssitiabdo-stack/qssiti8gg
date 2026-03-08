import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Image,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useAppTheme } from "@/src/context/ThemeContext";

const APP_NAME = "HALAQ";
const TYPE_SPEED_MS = 180;
const TOTAL_DURATION_MS = 5000;

type AppLaunchIntroProps = {
  onFinish: () => void;
};

export function AppLaunchIntro({ onFinish }: AppLaunchIntroProps) {
  const { colors: C } = useAppTheme();
  const [typedCount, setTypedCount] = useState(0);
  const iconOpacity = useRef(new Animated.Value(0)).current;
  const iconScale = useRef(new Animated.Value(0.82)).current;
  const titleLift = useRef(new Animated.Value(8)).current;
  const cursorOpacity = useRef(new Animated.Value(1)).current;
  const auraPulse = useRef(new Animated.Value(0)).current;
  const shimmerProgress = useRef(new Animated.Value(0)).current;
  const floatProgress = useRef(new Animated.Value(0)).current;
  const isDoneRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const typedName = useMemo(() => APP_NAME.slice(0, typedCount), [typedCount]);
  const auraScale = auraPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.88, 1.1],
  });
  const auraOpacity = auraPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.22, 0.5],
  });
  const ringOuterScale = auraPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.8, 1.35],
  });
  const ringOuterOpacity = auraPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.44, 0.08],
  });
  const ringInnerScale = auraPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.94, 1.22],
  });
  const ringInnerOpacity = auraPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.34, 0.12],
  });
  const shimmerTranslateX = shimmerProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [-170, 170],
  });
  const floatUp = floatProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -8],
  });
  const floatDown = floatProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 6],
  });

  useEffect(() => {
    const cursorAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(cursorOpacity, {
          toValue: 0.2,
          duration: 300,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(cursorOpacity, {
          toValue: 1,
          duration: 300,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ])
    );
    const auraAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(auraPulse, {
          toValue: 1,
          duration: 1450,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(auraPulse, {
          toValue: 0,
          duration: 1450,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
      ])
    );
    const shimmerAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerProgress, {
          toValue: 1,
          duration: 1700,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(shimmerProgress, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );
    const floatAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(floatProgress, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(floatProgress, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );

    cursorAnimation.start();
    auraAnimation.start();
    shimmerAnimation.start();
    floatAnimation.start();

    let charCount = 0;
    const typingInterval = setInterval(() => {
      charCount += 1;
      if (charCount > APP_NAME.length) return;
      setTypedCount(charCount);

      if (charCount === APP_NAME.length) {
        Animated.parallel([
          Animated.timing(iconOpacity, {
            toValue: 1,
            duration: 420,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.spring(iconScale, {
            toValue: 1,
            speed: 12,
            bounciness: 8,
            useNativeDriver: true,
          }),
          Animated.timing(titleLift, {
            toValue: 0,
            duration: 360,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]).start();
      }
    }, TYPE_SPEED_MS);

    const finishTimer = setTimeout(() => {
      if (isDoneRef.current) return;
      isDoneRef.current = true;
      onFinishRef.current();
    }, TOTAL_DURATION_MS);

    return () => {
      clearInterval(typingInterval);
      clearTimeout(finishTimer);
      cursorAnimation.stop();
      auraAnimation.stop();
      shimmerAnimation.stop();
      floatAnimation.stop();
    };
  }, [
    auraPulse,
    cursorOpacity,
    floatProgress,
    iconOpacity,
    iconScale,
    shimmerProgress,
    titleLift,
  ]);

  return (
    <View style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={["#0F1830", "#18274E", "#233A73"]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <View style={[styles.glowOrbTop, { backgroundColor: C.accent + "30" }]} />
        <View style={styles.glowOrbBottom} />
        <Animated.View style={[styles.auraWrap, { transform: [{ translateY: floatUp }] }]} pointerEvents="none">
          <Animated.View
            style={[
              styles.auraCore,
              { opacity: auraOpacity, transform: [{ scale: auraScale }] },
            ]}
          />
          <Animated.View
            style={[
              styles.auraRingOuter,
              { opacity: ringOuterOpacity, transform: [{ scale: ringOuterScale }] },
            ]}
          />
          <Animated.View
            style={[
              styles.auraRingInner,
              { borderColor: C.accent + "70", opacity: ringInnerOpacity, transform: [{ scale: ringInnerScale }] },
            ]}
          />
          <Animated.View style={[styles.sparkDotLeft, { transform: [{ translateY: floatDown }] }]} />
          <Animated.View style={[styles.sparkDotRight, { transform: [{ translateY: floatUp }] }]} />
        </Animated.View>

        <Animated.View style={[styles.content, { transform: [{ translateY: titleLift }] }]}>
          <View style={styles.nameRow}>
            <View style={styles.nameGlowMask}>
              <Animated.View
                style={[
                  styles.nameGlowSweep,
                  { transform: [{ translateX: shimmerTranslateX }, { rotate: "12deg" }] },
                ]}
              />
            </View>
            <Text style={styles.brandText}>{typedName}</Text>
            <Animated.Text style={[styles.cursor, { opacity: cursorOpacity }]}>|</Animated.Text>
          </View>

          <Animated.View
            style={[
              styles.iconContainer,
              {
                opacity: iconOpacity,
                transform: [{ scale: iconScale }],
              },
            ]}
          >
            <Image
              source={require("../assets/images/icon.png")}
              style={styles.icon}
              resizeMode="contain"
            />
          </Animated.View>
        </Animated.View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  glowOrbTop: {
    position: "absolute",
    top: -80,
    right: -40,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: undefined,
  },
  glowOrbBottom: {
    position: "absolute",
    bottom: -90,
    left: -30,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: "#10B98120",
  },
  auraWrap: {
    position: "absolute",
    bottom: 220,
    width: 260,
    height: 170,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
  },
  auraCore: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "#FCE7CC1E",
    borderWidth: 1,
    borderColor: "#FCE7CC55",
  },
  auraRingOuter: {
    position: "absolute",
    width: 172,
    height: 172,
    borderRadius: 86,
    borderWidth: 1,
    borderColor: "#B8C6FF88",
  },
  auraRingInner: {
    position: "absolute",
    width: 148,
    height: 148,
    borderRadius: 74,
    borderWidth: 1,
    borderColor: undefined,
  },
  sparkDotLeft: {
    position: "absolute",
    left: 46,
    top: 60,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#FFE08A",
    shadowColor: "#FFE08A",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.85,
    shadowRadius: 6,
    elevation: 3,
  },
  sparkDotRight: {
    position: "absolute",
    right: 52,
    bottom: 54,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#B8C6FF",
    shadowColor: "#B8C6FF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 5,
    elevation: 3,
  },
  content: {
    alignItems: "center",
    gap: 18,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    position: "relative",
  },
  nameGlowMask: {
    position: "absolute",
    left: -24,
    right: -24,
    top: -4,
    bottom: -4,
    borderRadius: 20,
    overflow: "hidden",
  },
  nameGlowSweep: {
    position: "absolute",
    top: -8,
    bottom: -8,
    width: 96,
    backgroundColor: "#FCE7CC40",
  },
  brandText: {
    fontSize: 38,
    color: "#FFE7B8",
    letterSpacing: 4,
    fontFamily: "Inter_700Bold",
  },
  cursor: {
    marginStart: 2,
    fontSize: 34,
    lineHeight: 40,
    color: "#B8C6FF",
    fontFamily: "Inter_600SemiBold",
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FCE7CC22",
    borderWidth: 1,
    borderColor: "#FCE7CC66",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 10,
  },
  icon: {
    width: 84,
    height: 84,
    borderRadius: 24,
  },
});
