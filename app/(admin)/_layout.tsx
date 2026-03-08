import React, { useEffect, useCallback } from "react";
import { ActivityIndicator, Easing, Platform, StyleSheet, View, Text } from "react-native";
import { Tabs, router } from "expo-router";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import { useI18n } from "@/src/context/LanguageContext";
import { useAppTheme } from "@/src/context/ThemeContext";
import { useAuth } from "@/src/context/AuthContext";
import type { AdminPermission } from "@/src/types";

export function useAdminPermission() {
  const { user } = useAuth();
  const hasPermission = useCallback((perm: AdminPermission): boolean => {
    if (!user || user.role !== "admin") return false;
    if (user.isSuperAdmin) return true;
    return user.adminPermissions?.includes(perm) ?? false;
  }, [user]);
  return { hasPermission, isSuperAdmin: user?.isSuperAdmin ?? false };
}

export function PermissionGate({ permission, children }: { permission: AdminPermission; children: React.ReactNode }) {
  const { user } = useAuth();
  const { hasPermission } = useAdminPermission();
  const { colors: C } = useAppTheme();
  const { t } = useI18n();

  if (!user) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: C.background }}>
        <ActivityIndicator size="large" color={C.accent} />
      </View>
    );
  }

  if (!hasPermission(permission)) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: C.background, padding: 32 }}>
        <Ionicons name="lock-closed" size={48} color={C.textTertiary} />
        <Text style={{ fontSize: 18, fontFamily: "Inter_700Bold", color: C.text, marginTop: 16, textAlign: "center" }}>
          {t("Access Restricted")}
        </Text>
        <Text style={{ fontSize: 14, fontFamily: "Inter_400Regular", color: C.textSecondary, marginTop: 8, textAlign: "center", lineHeight: 20 }}>
          {t("You don't have permission to access this section. Contact the super admin to update your permissions.")}
        </Text>
      </View>
    );
  }

  return <>{children}</>;
}

export default function AdminLayout() {
  const { colors: C, isDark } = useAppTheme();
  const { t } = useI18n();
  const { user } = useAuth();
  const { hasPermission } = useAdminPermission();
  const isIOS = Platform.OS === "ios";
  const isWeb = Platform.OS === "web";

  useEffect(() => {
    if (user && user.role !== "admin") {
      router.replace(user.role === "barber" ? "/(barber)" : "/(client)");
    }
  }, [user]);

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
        name="users"
        options={{
          title: t("Users"),
          tabBarIcon: ({ color, size }) => <Ionicons name="people-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="barbers"
        options={{
          title: t("Barbers"),
          tabBarIcon: ({ color, size }) => <Ionicons name="cut-outline" size={size} color={color} />,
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
        name="settings"
        options={{
          title: t("Settings"),
          tabBarIcon: ({ color, size }) => <Ionicons name="settings-outline" size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}
