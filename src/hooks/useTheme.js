// useTheme.js — compatibility wrapper.
// Theme state now lives in src/appTheme/themeEngine.js (saved in localStorage
// under "app-theme-prefs" and applied at start-up by initTheme() in index.js).
// This hook keeps the old API so any future import keeps working.

import { useCallback } from "react";
import { THEMES } from "../appTheme/themes.js";
import {
  applyPrefs,
  loadPrefs,
  previewTheme as previewThemeById,
  updatePrefs,
} from "../appTheme/themeEngine.js";
import { useThemeMode } from "../appTheme/useThemeMode.js";

export { THEMES };

export function useTheme() {
  const { id } = useThemeMode();

  const setTheme = useCallback((key) => {
    const theme = THEMES[key];
    if (!theme) return;
    updatePrefs((p) => ({ ...p, mode: theme.mode, [theme.mode]: key }));
  }, []);

  // Accepts a theme id, or a map of CSS variables for a one-off preview.
  const previewTheme = useCallback((idOrVars) => {
    if (typeof idOrVars === "string") {
      previewThemeById(idOrVars);
      return;
    }
    const root = document.documentElement;
    Object.entries(idOrVars || {}).forEach(([k, v]) => root.style.setProperty(k, v));
  }, []);

  const resetPreview = useCallback(() => applyPrefs(loadPrefs()), []);

  return {
    themeKey: id,
    theme: THEMES[id],
    setTheme,
    previewTheme,
    resetPreview,
    themes: THEMES,
  };
}
