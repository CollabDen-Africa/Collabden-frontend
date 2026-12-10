"use client";

import { useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  THEME_LOCAL_ONLY_KEY,
  THEME_STORAGE_KEY,
  applyTheme,
  getStoredTheme,
  normalizeTheme,
  storeTheme,
} from "@/lib/theme";

/**
 * Keeps the theme applied on every page (it used to be applied only while the Settings card was mounted):
 *  - re-applies when the signed-in account's saved theme loads (account value wins, so it follows you across devices)
 *  - follows OS changes while "system" is selected
 *  - follows changes made in another tab
 * Mount once, inside <AuthProvider>.
 */
export default function ThemeSync() {
  const { user } = useAuth();
  const accountTheme = (user as { theme?: string } | null)?.theme;

  useEffect(() => {
    if (!accountTheme) {
      const stored = getStoredTheme();
      if (stored) applyTheme(stored);
      return;
    }
    let localOnlyDefault = false;
    try {
      localOnlyDefault = localStorage.getItem(THEME_LOCAL_ONLY_KEY) === "1" && getStoredTheme() === "default";
    } catch {}
    if (localOnlyDefault) return applyTheme("default"); // backend can't store "default" yet
    const theme = normalizeTheme(accountTheme);
    storeTheme(theme);
    applyTheme(theme);
  }, [accountTheme]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const onSystemChange = () => getStoredTheme() === "system" && applyTheme("system");
    const onStorage = (e: StorageEvent) => e.key === THEME_STORAGE_KEY && applyTheme(normalizeTheme(e.newValue));
    mq.addEventListener("change", onSystemChange);
    window.addEventListener("storage", onStorage);
    return () => {
      mq.removeEventListener("change", onSystemChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return null;
}
