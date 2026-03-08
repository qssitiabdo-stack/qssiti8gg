import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SystemUI from "expo-system-ui";
import { Platform, useColorScheme as useSystemColorScheme } from "react-native";
import { buildColors, AppColors, ResolvedThemeName, AccentColorKey, ACCENT_PRESETS } from "@/constants/colors";

const THEME_MODE_KEY = "@halaq_theme_mode";
const ACCENT_KEY = "@halaq_accent_color";

export type ThemeMode = "system" | ResolvedThemeName;

interface ThemeContextValue {
  colors: AppColors;
  isDark: boolean;
  isThemeReady: boolean;
  resolvedTheme: ResolvedThemeName;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  themeMode: ThemeMode;
  accentColor: AccentColorKey;
  setAccentColor: (color: AccentColorKey) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function isThemeMode(value: string | null): value is ThemeMode {
  return value === "system" || value === "light" || value === "dark";
}

function isAccentColor(value: string | null): value is AccentColorKey {
  return !!value && value in ACCENT_PRESETS;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemColorScheme = useSystemColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>("system");
  const [accentColor, setAccentColorState] = useState<AccentColorKey>("coral");
  const [isThemeReady, setIsThemeReady] = useState(false);

  const resolvedTheme: ResolvedThemeName =
    themeMode === "system" ? (systemColorScheme === "dark" ? "dark" : "light") : themeMode;

  const colorPalette = useMemo(() => buildColors(accentColor), [accentColor]);

  useEffect(() => {
    async function loadPreferences() {
      try {
        const [storedMode, storedAccent] = await AsyncStorage.multiGet([THEME_MODE_KEY, ACCENT_KEY]);
        if (isThemeMode(storedMode[1])) {
          setThemeModeState(storedMode[1]);
        }
        if (isAccentColor(storedAccent[1])) {
          setAccentColorState(storedAccent[1]);
        }
      } catch {
      } finally {
        setIsThemeReady(true);
      }
    }

    loadPreferences();
  }, []);

  useEffect(() => {
    const backgroundColor = colorPalette[resolvedTheme].background;

    SystemUI.setBackgroundColorAsync(backgroundColor).catch(() => {});

    if (Platform.OS === "web" && typeof document !== "undefined") {
      document.documentElement.style.backgroundColor = backgroundColor;
      document.body.style.backgroundColor = backgroundColor;
    }
  }, [resolvedTheme, colorPalette]);

  async function setThemeMode(mode: ThemeMode) {
    setThemeModeState(mode);
    await AsyncStorage.setItem(THEME_MODE_KEY, mode);
  }

  async function setAccentColor(color: AccentColorKey) {
    setAccentColorState(color);
    await AsyncStorage.setItem(ACCENT_KEY, color);
  }

  const value = useMemo(
    () => ({
      colors: colorPalette[resolvedTheme],
      isDark: resolvedTheme === "dark",
      isThemeReady,
      resolvedTheme,
      setThemeMode,
      themeMode,
      accentColor,
      setAccentColor,
    }),
    [isThemeReady, resolvedTheme, themeMode, accentColor, colorPalette]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useAppTheme must be used within ThemeProvider");
  }
  return context;
}
