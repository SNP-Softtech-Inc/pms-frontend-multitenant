// themeEngine.js
// Single source of truth for the app theme. Framework-agnostic.
//
// Call initTheme() ONCE in main.jsx, before React renders. Previously the saved
// theme was only re-applied when the ThemeSettings page mounted, so a refresh
// on any other page fell back to the stylesheet's light colours.

import {
  THEMES,
  LIGHT_DEFAULT,
  DARK_DEFAULT,
  FONT_OPTIONS,
  SCALE_OPTIONS,
} from "./themes.js";

export const PREFS_KEY = "app-theme-prefs";
const LEGACY_THEME_KEY = "app-theme";
const LEGACY_CUSTOM_KEY = "app-theme-custom";

export const MODES = ["light", "dark", "system"];

export const DEFAULT_TYPOGRAPHY = {
  fontFamily: FONT_OPTIONS[0].value,
  fontScale: "100%",
};

export const DEFAULT_PREFS = {
  version: 2,
  mode: "system",
  light: LIGHT_DEFAULT,
  dark: DARK_DEFAULT,
  overrides: {}, // { [themeId]: { "--primary": "…", … } } — only changed tokens
  typography: DEFAULT_TYPOGRAPHY,
};

// ─── Storage helpers ────────────────────────────────────────────────────────

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);

function safeGet(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage full / blocked — theme still applies for this session */
  }
}

function safeRemove(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

function readJSON(key) {
  try {
    return JSON.parse(safeGet(key));
  } catch {
    return null;
  }
}

function cleanOverrides(raw) {
  if (!isObj(raw)) return {};
  const out = {};
  for (const [id, vars] of Object.entries(raw)) {
    if (!THEMES[id] || !isObj(vars)) continue;
    const valid = Object.fromEntries(
      Object.entries(vars).filter(
        ([k, v]) => k in THEMES[id].vars && typeof v === "string"
      )
    );
    if (Object.keys(valid).length) out[id] = valid;
  }
  return out;
}

function sanitize(raw) {
  const p = { ...DEFAULT_PREFS, ...(isObj(raw) ? raw : {}) };
  if (!MODES.includes(p.mode)) p.mode = DEFAULT_PREFS.mode;
  if (THEMES[p.light]?.mode !== "light") p.light = LIGHT_DEFAULT;
  if (THEMES[p.dark]?.mode !== "dark") p.dark = DARK_DEFAULT;
  p.overrides = cleanOverrides(p.overrides);

  const t = { ...DEFAULT_TYPOGRAPHY, ...(isObj(raw?.typography) ? raw.typography : {}) };
  if (!FONT_OPTIONS.some((o) => o.value === t.fontFamily))
    t.fontFamily = DEFAULT_TYPOGRAPHY.fontFamily;
  if (!SCALE_OPTIONS.some((o) => o.value === t.fontScale))
    t.fontScale = DEFAULT_TYPOGRAPHY.fontScale;
  p.typography = t;
  p.version = 2;
  return p;
}

/** Convert the old "app-theme" + "app-theme-custom" keys, once. */
function migrateLegacy() {
  const legacyId = safeGet(LEGACY_THEME_KEY);
  const legacyCustom = readJSON(LEGACY_CUSTOM_KEY);
  if (!legacyId && !legacyCustom) return null;

  const id = THEMES[legacyId] ? legacyId : LIGHT_DEFAULT;
  const theme = THEMES[id];
  const prefs = { ...DEFAULT_PREFS, mode: theme.mode, [theme.mode]: id };

  if (isObj(legacyCustom)) {
    prefs.typography = {
      fontFamily: legacyCustom["--font-family"],
      fontScale: legacyCustom["--font-scale"],
    };
    const diff = {};
    for (const [k, v] of Object.entries(legacyCustom)) {
      if (k in theme.vars && v !== theme.vars[k]) diff[k] = v;
    }
    if (Object.keys(diff).length) prefs.overrides = { [id]: diff };
  }

  safeRemove(LEGACY_THEME_KEY);
  safeRemove(LEGACY_CUSTOM_KEY);
  return sanitize(prefs);
}

export function loadPrefs() {
  const stored = readJSON(PREFS_KEY);
  if (stored) return sanitize(stored);

  const migrated = migrateLegacy();
  if (migrated) {
    safeSet(PREFS_KEY, JSON.stringify(migrated));
    return migrated;
  }
  return sanitize(DEFAULT_PREFS);
}

// ─── Resolve + apply ────────────────────────────────────────────────────────

export function systemPrefersDark() {
  try {
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  } catch {
    return false;
  }
}

/**
 * Work out which theme is actually in use.
 * System mode ALWAYS uses the two fixed defaults and ignores custom overrides.
 */
export function resolveTheme(prefs, systemDark = systemPrefersDark()) {
  const isSystem = prefs.mode === "system";
  const mode = isSystem ? (systemDark ? "dark" : "light") : prefs.mode;
  const id = isSystem
    ? mode === "dark"
      ? DARK_DEFAULT
      : LIGHT_DEFAULT
    : prefs[mode];
  const theme = THEMES[id];
  const overrides = isSystem ? {} : prefs.overrides[id] ?? {};
  return { id, mode, theme, vars: { ...theme.vars, ...overrides } };
}

function applyResolved({ id, mode, vars }, typography) {
  const root = document.documentElement;

  Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
  root.style.setProperty("--font-family", typography.fontFamily);
  root.style.setProperty("--font-scale", typography.fontScale);

  // Tailwind `dark:` variants, shadcn/Radix portals and native controls
  // (scrollbars, date pickers, <select> menus) all key off these.
  root.classList.toggle("dark", mode === "dark");
  root.classList.toggle("light", mode === "light");
  root.style.colorScheme = mode;
  root.dataset.theme = id;
  root.dataset.mode = mode;

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", `hsl(${vars["--background"]})`);
}

export function applyPrefs(prefs) {
  const resolved = resolveTheme(prefs);
  applyResolved(resolved, prefs.typography);
  return resolved;
}

/** Temporary preview (hover). Call applyPrefs(loadPrefs()) to restore. */
export function previewTheme(id, typography = loadPrefs().typography) {
  const theme = THEMES[id];
  if (theme) applyResolved({ id, mode: theme.mode, vars: theme.vars }, typography);
}

// ─── Change notification ────────────────────────────────────────────────────

const listeners = new Set();

export function subscribe(fn) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function notify(prefs) {
  listeners.forEach((fn) => fn(prefs));
}

/** Save → apply → notify. Every change is persisted immediately. */
export function setPrefs(next) {
  const prefs = sanitize(next);
  safeSet(PREFS_KEY, JSON.stringify(prefs));
  applyPrefs(prefs);
  notify(prefs);
  return prefs;
}

export function updatePrefs(updater) {
  const current = loadPrefs();
  return setPrefs(
    typeof updater === "function" ? updater(current) : { ...current, ...updater }
  );
}

// ─── Bootstrap ──────────────────────────────────────────────────────────────

let started = false;

export function initTheme() {
  if (typeof window === "undefined") return;
  applyPrefs(loadPrefs());
  if (started) return;
  started = true;

  // Follow the OS live while in "System default".
  const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
  const onSystemChange = () => {
    const prefs = loadPrefs();
    if (prefs.mode === "system") {
      applyPrefs(prefs);
      notify(prefs);
    }
  };
  if (mq?.addEventListener) mq.addEventListener("change", onSystemChange);
  else mq?.addListener?.(onSystemChange);

  // Keep other open tabs in sync.
  window.addEventListener("storage", (e) => {
    if (e.key === PREFS_KEY || e.key === null) {
      const prefs = loadPrefs();
      applyPrefs(prefs);
      notify(prefs);
    }
  });
}

/**
 * Use this in your logout handler instead of localStorage.clear(), so the
 * theme survives logout / next login.
 */
export function clearStorageKeepingTheme() {
  const saved = safeGet(PREFS_KEY);
  try {
    localStorage.clear();
  } catch {
    /* ignore */
  }
  if (saved) safeSet(PREFS_KEY, saved);
}
