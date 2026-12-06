// themes.js
// Every theme defines the FULL shadcn token set (including the *-foreground
// pairs for secondary / accent / destructive and the sidebar tokens).
// Missing tokens were the main cause of unreadable text and odd hover colours:
// e.g. menus hover with `bg-accent text-accent-foreground`, and dark themes
// never set --accent-foreground, so it fell back to the light stylesheet value.
//
// Themes are generated from two factories so every light theme and every dark
// theme follows the same lightness ladder and contrast rules.

import { WHITE } from "./colorUtils.js";

const r = Math.round;

function sidebar(v) {
  return {
    "--sidebar-background": v["--card"],
    "--sidebar-foreground": v["--foreground"],
    "--sidebar-primary": v["--primary"],
    "--sidebar-primary-foreground": v["--primary-foreground"],
    "--sidebar-accent": v["--accent"],
    "--sidebar-accent-foreground": v["--accent-foreground"],
    "--sidebar-border": v["--border"],
    "--sidebar-ring": v["--ring"],
  };
}

function lightTheme({
  hue,
  sat = 20,
  primary,
  primaryFg = WHITE,
  bg,
  card = WHITE,
  fgSat = 40,
}) {
  const fg = `${hue} ${fgSat}% 11%`;
  const subtle = `${hue} ${sat}% 95%`;
  const v = {
    "--background": bg ?? `${hue} ${r(sat * 1.5)}% 98%`,
    "--foreground": fg,
    "--card": card,
    "--card-foreground": fg,
    "--popover": card,
    "--popover-foreground": fg,
    "--primary": primary,
    "--primary-foreground": primaryFg,
    "--secondary": subtle,
    "--secondary-foreground": `${hue} ${fgSat}% 16%`,
    "--muted": subtle,
    "--muted-foreground": `${hue} 14% 38%`,
    "--accent": `${hue} ${r(sat * 1.4)}% 92%`,
    "--accent-foreground": `${hue} ${fgSat}% 14%`,
    "--border": `${hue} ${sat}% 86%`,
    "--input": `${hue} ${sat}% 82%`,
    "--ring": primary,
    "--destructive": "0 72% 45%",
    "--destructive-foreground": WHITE,
    "--success": "142 72% 29%",
    "--success-foreground": WHITE,
    "--warning": "38 92% 50%",
    "--warning-foreground": "30 60% 10%",
  };
  return { ...v, ...sidebar(v) };
}

function darkTheme({ hue, sat = 30, primary, primaryFg, fgSat = 25, bgL = 8 }) {
  const fg = `${hue} ${fgSat}% 94%`;
  const s2 = r(sat * 0.8);
  const s3 = r(sat * 0.7);
  const v = {
    "--background": `${hue} ${sat}% ${bgL}%`,
    "--foreground": fg,
    "--card": `${hue} ${sat}% ${bgL + 4}%`,
    "--card-foreground": fg,
    "--popover": `${hue} ${sat}% ${bgL + 6}%`,
    "--popover-foreground": fg,
    "--primary": primary,
    "--primary-foreground": primaryFg,
    "--secondary": `${hue} ${s2}% ${bgL + 10}%`,
    "--secondary-foreground": fg,
    "--muted": `${hue} ${s2}% ${bgL + 10}%`,
    "--muted-foreground": `${hue} 12% 68%`,
    "--accent": `${hue} ${s2}% ${bgL + 14}%`,
    "--accent-foreground": fg,
    "--border": `${hue} ${s3}% ${bgL + 13}%`,
    "--input": `${hue} ${s3}% ${bgL + 18}%`,
    "--ring": primary,
    "--destructive": "0 72% 63%",
    "--destructive-foreground": "0 0% 8%",
    "--success": "142 60% 50%",
    "--success-foreground": "150 40% 8%",
    "--warning": "38 92% 55%",
    "--warning-foreground": "30 60% 10%",
  };
  return { ...v, ...sidebar(v) };
}

export const THEMES = {
  // ── Light ────────────────────────────────────────────────────────────────
  default: {
    mode: "light",
    label: "Ocean Blue",
    emoji: "🌊",
    description: "Clean & professional",
    vars: lightTheme({ hue: 214, primary: "221 83% 53%" }),
  },
  violet: {
    mode: "light",
    label: "Violet Dusk",
    emoji: "🔮",
    description: "Soft purple tones",
    vars: lightTheme({ hue: 262, primary: "262 70% 54%" }),
  },
  emerald: {
    mode: "light",
    label: "Emerald",
    emoji: "🌿",
    description: "Fresh greens",
    vars: lightTheme({ hue: 155, sat: 22, primary: "160 84% 27%" }),
  },
  rose: {
    mode: "light",
    label: "Rose Quartz",
    emoji: "🌸",
    description: "Warm pinks",
    vars: lightTheme({ hue: 340, primary: "343 72% 48%" }),
  },
  amber: {
    mode: "light",
    label: "Amber Glow",
    emoji: "🟡",
    description: "Warm golden tones",
    vars: lightTheme({
      hue: 38,
      sat: 30,
      primary: "35 92% 40%",
      primaryFg: "30 60% 10%",
      fgSat: 45,
    }),
  },
  slate: {
    mode: "light",
    label: "Slate Mono",
    emoji: "🩶",
    description: "Neutral grey",
    vars: lightTheme({ hue: 220, sat: 14, primary: "220 16% 24%", fgSat: 25 }),
  },
  arctic: {
    mode: "light",
    label: "Arctic",
    emoji: "🧊",
    description: "Icy cool whites",
    vars: lightTheme({ hue: 200, sat: 28, primary: "200 96% 36%", fgSat: 50 }),
  },
  sand: {
    mode: "light",
    label: "Sand Dune",
    emoji: "🏜️",
    description: "Warm neutral beige",
    vars: lightTheme({
      hue: 34,
      sat: 24,
      primary: "26 62% 38%",
      bg: "38 38% 96%",
      card: "40 50% 99%",
      fgSat: 35,
    }),
  },
  copper: {
    mode: "light",
    label: "Copper",
    emoji: "🟤",
    description: "Metallic warm brown",
    vars: lightTheme({ hue: 22, sat: 22, primary: "20 78% 40%" }),
  },

  // ── Dark ─────────────────────────────────────────────────────────────────
  dark: {
    mode: "dark",
    label: "Dark Mode",
    emoji: "🌑",
    description: "Easy on the eyes",
    vars: darkTheme({
      hue: 222,
      sat: 40,
      primary: "213 94% 66%",
      primaryFg: "222 47% 11%",
    }),
  },
  midnight: {
    mode: "dark",
    label: "Midnight",
    emoji: "🌃",
    description: "Deep navy luxury",
    vars: darkTheme({
      hue: 228,
      sat: 45,
      primary: "228 90% 72%",
      primaryFg: "228 50% 12%",
      bgL: 7,
    }),
  },
  forest: {
    mode: "dark",
    label: "Forest Night",
    emoji: "🌲",
    description: "Dark earthy greens",
    vars: darkTheme({
      hue: 150,
      sat: 22,
      primary: "142 60% 50%",
      primaryFg: "150 40% 8%",
      fgSat: 18,
    }),
  },
  crimson: {
    mode: "dark",
    label: "Crimson",
    emoji: "🔴",
    description: "Bold red, dark base",
    vars: darkTheme({
      hue: 0,
      sat: 16,
      primary: "0 84% 66%",
      primaryFg: "0 40% 8%",
      fgSat: 14,
    }),
  },
  grape: {
    mode: "dark",
    label: "Grape",
    emoji: "🍇",
    description: "Rich dark purple",
    vars: darkTheme({
      hue: 276,
      sat: 28,
      primary: "280 80% 74%",
      primaryFg: "278 40% 10%",
      fgSat: 20,
    }),
  },
  obsidian: {
    mode: "dark",
    label: "Obsidian",
    emoji: "⬛",
    description: "True black minimal",
    vars: darkTheme({
      hue: 0,
      sat: 0,
      primary: "0 0% 92%",
      primaryFg: "0 0% 8%",
      fgSat: 0,
      bgL: 5,
    }),
  },
};

/** The only two themes "System default" ever uses. */
export const LIGHT_DEFAULT = "default";
export const DARK_DEFAULT = "dark";

export const LIGHT_THEME_IDS = Object.keys(THEMES).filter(
  (id) => THEMES[id].mode === "light"
);
export const DARK_THEME_IDS = Object.keys(THEMES).filter(
  (id) => THEMES[id].mode === "dark"
);

export const FONT_OPTIONS = [
  { value: "'Geist', sans-serif", label: "Geist (Vercel Clean)" },
  { value: "'Inter', sans-serif", label: "Inter (Classic Sans)" },
  { value: "'Roboto', sans-serif", label: "Roboto (Modern Tech)" },
  { value: "'Playfair Display', serif", label: "Playfair (Elegant Serif)" },
];

export const SCALE_OPTIONS = [
  { value: "93.75%", label: "Small (Compact)" },
  { value: "100%", label: "Medium (Default)" },
  { value: "106.25%", label: "Large (Readable)" },
  { value: "112.5%", label: "Extra Large" },
];
