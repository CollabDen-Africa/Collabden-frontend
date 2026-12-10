"use client";

import React, { useEffect, useState } from "react";
import { FiSun, FiMoon, FiMonitor, FiLayers } from "react-icons/fi";
import type { IconType } from "react-icons";
import { THEME_LOCAL_ONLY_KEY, applyTheme, getStoredTheme, normalizeTheme, storeTheme, type Theme } from "@/lib/theme";

interface ThemePreferenceProps {
  /** The theme saved on the account (any case, e.g. "DARK"). */
  initialTheme?: string | null;
  /** Save to the backend. Rejections are handled by the caller; the theme stays applied on this device. */
  onThemeChange?: (theme: Theme) => Promise<void>;
}

const OPTIONS: { value: Theme; label: string; Icon: IconType }[] = [
  { value: "default", label: "Default", Icon: FiLayers },
  { value: "light", label: "Light", Icon: FiSun },
  { value: "dark", label: "Dark", Icon: FiMoon },
  { value: "system", label: "System", Icon: FiMonitor },
];

export default function ThemePreference({ initialTheme, onThemeChange }: ThemePreferenceProps) {
  const [activeTheme, setActiveTheme] = useState<Theme>("default");
  const [isSaving, setIsSaving] = useState(false);

  // This device's choice (kept in sync by <ThemeSync/>) wins; otherwise show the account's value.
  useEffect(() => {
    setActiveTheme(getStoredTheme() ?? normalizeTheme(initialTheme));
  }, [initialTheme]);

  const handleThemeClick = async (theme: Theme) => {
    if (theme === activeTheme) return;

    // Instant: apply + remember on this device, then sync to the account.
    setActiveTheme(theme);
    storeTheme(theme);
    try {
      localStorage.removeItem(THEME_LOCAL_ONLY_KEY);
    } catch {}
    applyTheme(theme);

    if (!onThemeChange) return;
    setIsSaving(true);
    try {
      await onThemeChange(theme);
    } catch (error) {
      console.error("Failed to sync theme with backend", error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="w-full bg-glass-bg border-[1.6px] border-glass-border rounded-[35px] p-8.75 flex flex-col gap-5.75 backdrop-blur-md">
      <div className="flex justify-between items-center w-full">
        <span className="font-inter font-medium text-[20.5px] text-primary-blue">Theme Preference</span>
        {isSaving && <span className="font-raleway text-[13px] text-text-muted-theme animate-pulse">Saving...</span>}
      </div>

      <div className="flex flex-row flex-wrap gap-4.25" role="radiogroup" aria-label="Theme">
        {OPTIONS.map(({ value, label, Icon }) => {
          const selected = activeTheme === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => handleThemeClick(value)}
              className={`flex items-center gap-3 px-5.75 py-3 rounded-[23.5px] border-[1.6px] transition-all ${
                selected
                  ? "bg-primary-green border-primary-green text-white"
                  : "bg-glass-bg border-glass-border text-text-muted-theme hover:border-foreground/30"
              }`}
            >
              <Icon size={20} className={selected ? "text-white" : "text-text-muted-theme"} />
              <span className="font-inter font-medium text-[20.5px]">{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
