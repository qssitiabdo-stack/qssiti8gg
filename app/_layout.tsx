import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { QueryClientProvider } from "@tanstack/react-query";
import { Stack, router, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect, useState } from "react";
import { Platform } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { AppLaunchIntro } from "@/components/AppLaunchIntro";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { queryClient } from "@/lib/query-client";
import { AuthProvider, useAuth } from "@/src/context/AuthContext";
import { BookingProvider } from "@/src/context/BookingContext";
import { LanguageProvider, useI18n } from "@/src/context/LanguageContext";
import { AlertProvider } from "@/src/context/AlertContext";
import { NotificationProvider } from "@/src/context/NotificationContext";
import { ThemeProvider, useAppTheme } from "@/src/context/ThemeContext";

SplashScreen.preventAutoHideAsync();

function AuthGuard() {
  const { user, isLoading } = useAuth();
  const segments = useSegments();

  useEffect(() => {
    if (isLoading) return;
    const inAuth = segments[0] === "(auth)";
    const inAdmin = segments[0] === "(admin)";
    const inBarber = segments[0] === "(barber)";
    const inClient = segments[0] === "(client)";

    if (!user && !inAuth) {
      router.replace("/(auth)/onboarding");
    } else if (user && inAuth) {
      if (user.role === "admin") {
        router.replace("/(admin)");
      } else if (user.role === "barber") {
        router.replace("/(barber)");
      } else {
        router.replace("/(client)");
      }
    } else if (user && inAdmin && user.role !== "admin") {
      router.replace(user.role === "barber" ? "/(barber)" : "/(client)");
    } else if (user && inBarber && user.role === "client") {
      router.replace("/(client)");
    }
  }, [user, isLoading, segments]);

  return null;
}

function RootLayoutNav() {
  const { isRTL } = useI18n();
  const defaultPushAnimation = Platform.OS === "ios"
    ? (isRTL ? "slide_from_left" : "slide_from_right")
    : "fade_from_bottom";

  return (
    <>
      <AuthGuard />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: defaultPushAnimation,
          animationDuration: 320,
          gestureEnabled: true,
          fullScreenGestureEnabled: Platform.OS === "ios",
          animationMatchesGesture: Platform.OS === "ios",
        }}
      >
        <Stack.Screen name="index" options={{ animation: "fade", animationDuration: 240 }} />
        <Stack.Screen name="(auth)" options={{ animation: "fade", animationDuration: 260 }} />
        <Stack.Screen name="(client)" />
        <Stack.Screen name="(barber)" />
        <Stack.Screen name="(admin)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="barber/[id]" />
        <Stack.Screen
          name="booking/new"
          options={{
            presentation: "modal",
            animation: "slide_from_bottom",
            animationDuration: 420,
            gestureDirection: "vertical",
          }}
        />
        <Stack.Screen name="tracking/[bookingId]" options={{ animationDuration: 360 }} />
        <Stack.Screen name="notifications/inbox" options={{ animation: defaultPushAnimation, animationDuration: 320 }} />
        <Stack.Screen name="settings/notifications" options={{ animation: defaultPushAnimation, animationDuration: 320 }} />
      </Stack>
    </>
  );
}

function RootLayoutProviders({
  showLaunchIntro,
  onLaunchIntroDone,
}: {
  showLaunchIntro: boolean;
  onLaunchIntroDone: () => void;
}) {
  const { colors, isThemeReady, resolvedTheme } = useAppTheme();
  const { isLanguageReady, isRTL } = useI18n();

  if (!isThemeReady || !isLanguageReady) return null;

  return (
    <ErrorBoundary>
      <StatusBar
        style={resolvedTheme === "dark" ? "light" : "dark"}
        backgroundColor={colors.background}
      />
      <QueryClientProvider client={queryClient}>
        <GestureHandlerRootView
          style={{ flex: 1, backgroundColor: colors.background, direction: isRTL ? "rtl" : "ltr" }}
        >
          <KeyboardProvider>
            <AlertProvider>
              <AuthProvider>
                <NotificationProvider>
                  <BookingProvider>
                    <RootLayoutNav />
                  </BookingProvider>
                </NotificationProvider>
              </AuthProvider>
            </AlertProvider>
          </KeyboardProvider>
          {showLaunchIntro ? <AppLaunchIntro onFinish={onLaunchIntroDone} /> : null}
        </GestureHandlerRootView>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  const [showLaunchIntro, setShowLaunchIntro] = useState(true);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <ThemeProvider>
      <LanguageProvider>
        <RootLayoutProviders
          showLaunchIntro={showLaunchIntro}
          onLaunchIntroDone={() => setShowLaunchIntro(false)}
        />
      </LanguageProvider>
    </ThemeProvider>
  );
}
