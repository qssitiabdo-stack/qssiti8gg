import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  AppLanguage,
  APP_LANGUAGES,
  detectDefaultLanguage,
  getLanguageLabel,
  isRtlLanguage,
  setCurrentLanguage,
  translate,
} from "@/src/lib/localization";

const LANGUAGE_KEY = "@halaq_language";

type LanguageContextValue = {
  isLanguageReady: boolean;
  isRTL: boolean;
  language: AppLanguage;
  setLanguage: (language: AppLanguage) => Promise<void>;
  t: (key: string, params?: Record<string, string | number | null | undefined>) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

function isAppLanguage(value: string | null): value is AppLanguage {
  return APP_LANGUAGES.some((language) => language === value);
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>("en");
  const [isLanguageReady, setIsLanguageReady] = useState(false);

  useEffect(() => {
    async function loadLanguage() {
      try {
        const storedLanguage = await AsyncStorage.getItem(LANGUAGE_KEY);
        const nextLanguage = isAppLanguage(storedLanguage) ? storedLanguage : detectDefaultLanguage();
        setCurrentLanguage(nextLanguage);
        setLanguageState(nextLanguage);
      } catch {
        const fallbackLanguage = detectDefaultLanguage();
        setCurrentLanguage(fallbackLanguage);
        setLanguageState(fallbackLanguage);
      } finally {
        setIsLanguageReady(true);
      }
    }

    loadLanguage();
  }, []);

  useEffect(() => {
    setCurrentLanguage(language);

    if (typeof document !== "undefined") {
      const dir = isRtlLanguage(language) ? "rtl" : "ltr";
      document.documentElement.lang = language;
      document.documentElement.dir = dir;
      document.body.lang = language;
      document.body.dir = dir;
    }
  }, [language]);

  async function setLanguage(languageValue: AppLanguage) {
    setCurrentLanguage(languageValue);
    setLanguageState(languageValue);
    await AsyncStorage.setItem(LANGUAGE_KEY, languageValue);
  }

  const value = useMemo<LanguageContextValue>(
    () => ({
      isLanguageReady,
      isRTL: isRtlLanguage(language),
      language,
      setLanguage,
      t: (key, params) => translate(key, params, language),
    }),
    [isLanguageReady, language]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useI18n() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error("useI18n must be used within LanguageProvider");
  }

  return context;
}

export function useLanguageLabel(language: AppLanguage) {
  const { language: currentLanguage } = useI18n();
  return getLanguageLabel(language, currentLanguage);
}
