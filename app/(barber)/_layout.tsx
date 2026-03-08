import React, { useEffect, useMemo, useRef } from "react";
import { Easing, Platform, StyleSheet, View } from "react-native";
import { isLiquidGlassAvailable } from "expo-glass-effect";
import { Tabs } from "expo-router";
import { NativeTabs, Icon, Label } from "expo-router/unstable-native-tabs";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import { useI18n } from "@/src/context/LanguageContext";
import { useAppTheme } from "@/src/context/ThemeContext";
import { useAuth } from "@/src/context/AuthContext";
import { useBookings } from "@/src/context/BookingContext";
import { startBarberTrackingForBooking, stopBarberTrackingForBooking } from "@/src/services/barberTrackingService";

function NativeBarberTabs() {
  const { t } = useI18n();

  return (
    <NativeTabs>
      <NativeTabs.Trigger name="index">
        <Icon sf={{ default: "chart.bar", selected: "chart.bar.fill" }} />
        <Label>{t("Dashboard")}</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="bookings">
        <Icon sf={{ default: "calendar.badge.clock", selected: "calendar.badge.clock" }} />
        <Label>{t("Bookings")}</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="services">
        <Icon sf={{ default: "list.bullet", selected: "list.bullet" }} />
        <Label>{t("Services")}</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <Icon sf={{ default: "person", selected: "person.fill" }} />
        <Label>{t("Profile")}</Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

function ClassicBarberTabs() {
  const { colors: C, isDark } = useAppTheme();
  const { t } = useI18n();
  const isIOS = Platform.OS === "ios";
  const isWeb = Platform.OS === "web";

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: "shift",
        transitionSpec: {
          animation: "timing",
          config: {
            duration: 260,
            easing: Easing.out(Easing.cubic),
          },
        },
        sceneStyle: { backgroundColor: C.background },
        tabBarActiveTintColor: C.tint,
        tabBarInactiveTintColor: C.tabIconDefault,
        tabBarStyle: {
          position: "absolute",
          backgroundColor: isIOS ? "transparent" : C.surface,
          borderTopWidth: isWeb ? 1 : 0,
          borderTopColor: C.border,
          elevation: 0,
          ...(isWeb ? { height: 84 } : {}),
        },
        tabBarBackground: () =>
          isIOS ? (
            <BlurView intensity={100} tint={isDark ? "dark" : "light"} style={StyleSheet.absoluteFill} />
          ) : isWeb ? (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: C.surface }]} />
          ) : null,
        tabBarLabelStyle: {
          fontFamily: "Inter_500Medium",
          fontSize: 11,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("Dashboard"),
          tabBarIcon: ({ color, size }) => <Ionicons name="grid-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          title: t("Bookings"),
          tabBarIcon: ({ color, size }) => <Ionicons name="calendar-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="services"
        options={{
          title: t("Services"),
          tabBarIcon: ({ color, size }) => <Ionicons name="list-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t("Profile"),
          tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}

export default function BarberLayout() {
  const { themeMode } = useAppTheme();
  const { user } = useAuth();
  const { getBarberBookings } = useBookings();
  const trackedBookingIdsRef = useRef<Set<string>>(new Set());
  const barberBookings = useMemo(
    () => (user ? getBarberBookings(user.id) : []),
    [getBarberBookings, user]
  );

  const activeBookings = useMemo(() => {
    const todayStr = new Date().toISOString().split("T")[0];
    return barberBookings.filter((booking) => booking.status === "confirmed" && booking.date >= todayStr);
  }, [barberBookings]);

  useEffect(() => {
    if (!user || user.role !== "barber") return;

    const nextIds = new Set(activeBookings.map((booking) => booking.id));

    for (const booking of activeBookings) {
      if (trackedBookingIdsRef.current.has(booking.id)) continue;
      trackedBookingIdsRef.current.add(booking.id);
      startBarberTrackingForBooking({
        bookingId: booking.id,
        barberId: booking.barberId,
        clientId: booking.clientId,
      }).catch(() => {
        trackedBookingIdsRef.current.delete(booking.id);
      });
    }

    for (const existingId of Array.from(trackedBookingIdsRef.current)) {
      if (nextIds.has(existingId)) continue;
      trackedBookingIdsRef.current.delete(existingId);
      stopBarberTrackingForBooking(existingId).catch(() => {});
    }
  }, [activeBookings, user]);

  useEffect(() => {
    const trackedBookingIds = trackedBookingIdsRef.current;
    return () => {
      for (const bookingId of Array.from(trackedBookingIds)) {
        stopBarberTrackingForBooking(bookingId).catch(() => {});
      }
      trackedBookingIds.clear();
    };
  }, []);

  if (isLiquidGlassAvailable() && themeMode === "system") {
    return <NativeBarberTabs />;
  }
  return <ClassicBarberTabs />;
}
