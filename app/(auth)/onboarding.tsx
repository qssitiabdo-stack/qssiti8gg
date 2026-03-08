import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  FlatList,
  Pressable,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useSharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  interpolate,
  withSpring,
  useAnimatedRef,
} from "react-native-reanimated";
import { Feather } from "@expo/vector-icons";
import { useI18n } from "@/src/context/LanguageContext";
import { useAppTheme } from "@/src/context/ThemeContext";
import { AppColors } from "@/constants/colors";

const { width } = Dimensions.get("window");

const SLIDES = [
  {
    id: "1",
    title: "Your Barber,\nOn Demand",
    subtitle: "Discover top-rated barbers near you. Book in seconds, arrive looking sharp.",
    accentText: "1,200+ barbers",
    accentSub: "across Morocco",
    icon: "scissors" as const,
    gradient: ["#1A1A2E", "#0F0F23"] as const,
  },
  {
    id: "2",
    title: "Skip the\nWaiting Room",
    subtitle: "Choose your time, pick your service. Show up when you're ready — no waiting.",
    accentText: "Real-time slots",
    accentSub: "always available",
    icon: "calendar" as const,
    gradient: ["#0F0F23", "#1A1A2E"] as const,
  },
  {
    id: "3",
    title: "Built for\nBarbers Too",
    subtitle: "Manage your schedule, grow your clientele, and get paid faster — all in one place.",
    accentText: "Join as barber",
    accentSub: "start earning today",
    icon: "briefcase" as const,
    gradient: ["#1A1A2E", "#16213E"] as const,
  },
];

const AnimatedFlatList = Animated.createAnimatedComponent(FlatList);

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const { colors: C } = useAppTheme();
  const scrollX = useSharedValue(0);
  const flatListRef = useAnimatedRef<FlatList>();
  const [currentIndex, setCurrentIndex] = useState(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x;
    },
  });

  function goNext() {
    if (currentIndex < SLIDES.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1, animated: true });
      setCurrentIndex(currentIndex + 1);
    } else {
      router.push("/(auth)/role-select");
    }
  }

  function skip() {
    router.push("/(auth)/role-select");
  }

  return (
    <View style={styles.container}>
      <AnimatedFlatList
        ref={flatListRef as any}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={scrollHandler}
        onMomentumScrollEnd={(e) => {
          const idx = Math.round(e.nativeEvent.contentOffset.x / width);
          setCurrentIndex(idx);
        }}
        keyExtractor={(item: any) => item.id}
        renderItem={({ item, index }: { item: any; index: number }) => (
          <SlideItem item={item} index={index} scrollX={scrollX} C={C} />
        )}
      />

      <View
        style={[
          styles.footer,
          {
            paddingBottom: insets.bottom + 16,
            paddingTop: Platform.OS === "web" ? 67 + 16 : 16,
          },
        ]}
      >
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <DotIndicator key={i} index={i} scrollX={scrollX} C={C} />
          ))}
        </View>

        <View style={styles.actions}>
          {currentIndex < SLIDES.length - 1 && (
            <Pressable
              onPress={skip}
              style={({ pressed }) => [styles.skipBtn, { opacity: pressed ? 0.6 : 1 }]}
            >
              <Text style={styles.skipText}>{t("Skip")}</Text>
            </Pressable>
          )}

          <Pressable
            onPress={goNext}
            style={({ pressed }) => [styles.nextBtn, { opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
          >
            <LinearGradient
              colors={[C.accentGradientStart, C.accentGradientEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.nextGradient}
            >
              <Text style={styles.nextText}>
                {currentIndex === SLIDES.length - 1 ? t("Get Started") : t("Next")}
              </Text>
              <Feather name="arrow-right" size={18} color="#fff" />
            </LinearGradient>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function SlideItem({
  item,
  index,
  scrollX,
  C,
}: {
  item: (typeof SLIDES)[0];
  index: number;
  scrollX: Animated.SharedValue<number>;
  C: AppColors;
}) {
  const { t } = useI18n();

  const animStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      scrollX.value,
      [(index - 1) * width, index * width, (index + 1) * width],
      [0, 1, 0],
      "clamp"
    );
    const translateY = interpolate(
      scrollX.value,
      [(index - 1) * width, index * width, (index + 1) * width],
      [30, 0, 30],
      "clamp"
    );
    return { opacity, transform: [{ translateY }] };
  });

  return (
    <LinearGradient colors={item.gradient} style={styles.slide}>
      <Animated.View style={[styles.slideContent, animStyle]}>
        <View style={styles.iconContainer}>
          <View style={[styles.iconBg, { backgroundColor: C.accent + "20" }]}>
            <Feather name={item.icon} size={52} color={C.accent} />
          </View>
        </View>

        <View style={styles.accentChip}>
          <View style={[styles.accentDot, { backgroundColor: C.accent }]} />
          <Text style={[styles.accentText, { color: C.accent }]}>{t(item.accentText)}</Text>
          <Text style={styles.accentSub}> {t(item.accentSub)}</Text>
        </View>

        <Text style={styles.title}>{t(item.title)}</Text>
        <Text style={styles.subtitle}>{t(item.subtitle)}</Text>
      </Animated.View>
    </LinearGradient>
  );
}

function DotIndicator({
  index,
  scrollX,
  C,
}: {
  index: number;
  scrollX: Animated.SharedValue<number>;
  C: AppColors;
}) {
  const animStyle = useAnimatedStyle(() => {
    const isActive = Math.round(scrollX.value / width) === index;
    const w = withSpring(isActive ? 24 : 8, { damping: 15 });
    const opacity = interpolate(
      scrollX.value,
      [(index - 1) * width, index * width, (index + 1) * width],
      [0.4, 1, 0.4],
      "clamp"
    );
    return { width: w, opacity };
  });

  return <Animated.View style={[styles.dot, { backgroundColor: C.accent }, animStyle]} />;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0F0F23" },
  slide: { width, flex: 1, justifyContent: "center" },
  slideContent: {
    paddingHorizontal: 32,
    paddingTop: 80,
    gap: 20,
  },
  iconContainer: {
    marginBottom: 8,
  },
  iconBg: {
    width: 100,
    height: 100,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  accentChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  accentDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  accentText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.5,
  },
  accentSub: {
    fontSize: 13,
    color: "#6B7280",
    fontFamily: "Inter_400Regular",
  },
  title: {
    fontSize: 40,
    color: "#F9FAFB",
    fontFamily: "Inter_700Bold",
    lineHeight: 48,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    color: "#9CA3AF",
    fontFamily: "Inter_400Regular",
    lineHeight: 26,
  },
  footer: {
    paddingHorizontal: 24,
    gap: 20,
    backgroundColor: "#0F0F23",
  },
  dots: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  skipBtn: {
    paddingVertical: 14,
    paddingHorizontal: 20,
  },
  skipText: {
    color: "#6B7280",
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
  nextBtn: {
    flex: 1,
    borderRadius: 14,
    overflow: "hidden",
  },
  nextGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    gap: 8,
  },
  nextText: {
    color: "#fff",
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
});
