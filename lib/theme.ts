export type Theme = "default" | "light" | "dark" | "system";
export type ResolvedTheme = "default" | "light" | "dark";

export const THEMES: Theme[] = ["default", "light", "dark", "system"];
export const THEME_STORAGE_KEY = "app-theme";
/** Set when the backend couldn't store "default" (older enum), so the local choice isn't overwritten by SYSTEM. */
export const THEME_LOCAL_ONLY_KEY = "app-theme-local-only";

/** Accepts backend values (LIGHT / DARK / SYSTEM / DEFAULT) or local ones; unknown -> "default". */
export const normalizeTheme = (value: unknown): Theme => {
  const t = String(value ?? "").toLowerCase();
  return (THEMES as string[]).includes(t) ? (t as Theme) : "default";
};

/** Backend enum is upper-case (profile.schema.js accepts any case, but stores LIGHT | DARK | SYSTEM [| DEFAULT]). */
export const toBackendTheme = (theme: Theme) => theme.toUpperCase();

export const resolveTheme = (theme: Theme): ResolvedTheme => {
  if (theme !== "system") return theme;
  return typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
};

export function getStoredTheme(): Theme | null {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    return raw ? normalizeTheme(raw) : null;
  } catch {
    return null;
  }
}

export function storeTheme(theme: Theme) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    /* private mode etc. - the theme still applies for this session */
  }
}

export function applyTheme(theme: Theme) {
  if (typeof document === "undefined") return;
  const resolved = resolveTheme(theme);
  const root = document.documentElement;
  root.setAttribute("data-theme", resolved);
  root.style.colorScheme = resolved === "light" ? "light" : "dark"; // native inputs, scrollbars
}

/**
 * Runs before first paint (put it in <head> of the root layout) so the page never flashes the wrong theme.
 * Keep in sync with resolveTheme/applyTheme above.
 */
export const themeInitScript = `(function(){try{var t=(localStorage.getItem("${THEME_STORAGE_KEY}")||"default").toLowerCase();if(["default","light","dark","system"].indexOf(t)<0)t="default";var r=t;if(t==="system")r=window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";var d=document.documentElement;d.setAttribute("data-theme",r);d.style.colorScheme=r==="light"?"light":"dark";}catch(e){}})();`;
