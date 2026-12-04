// colorUtils.js
// Pure colour helpers (no DOM / canvas needed). Theme values are stored as
// shadcn-style HSL channel strings: "217 89% 61%".

export const WHITE = "0 0% 100%";

export function parseHsl(str) {
  const m = String(str ?? "")
    .trim()
    .match(/^(-?[\d.]+)\s+([\d.]+)%\s+([\d.]+)%$/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

export function hslToRgb(h, s, l) {
  s /= 100;
  l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) =>
    l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)].map((x) => Math.round(x * 255));
}

export function hslToHex(hslStr, fallback = "#6b7280") {
  const p = parseHsl(hslStr);
  if (!p) return fallback;
  return (
    "#" +
    hslToRgb(...p)
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("")
  );
}

export function hexToHsl(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }

  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

function luminance(hslStr) {
  const p = parseHsl(hslStr);
  if (!p) return null;
  const [r, g, b] = hslToRgb(...p).map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two HSL channel strings (1 – 21). */
export function contrastRatio(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  if (la == null || lb == null) return 21;
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Pick a readable text colour for a background. Tries the candidates in order
 * and returns the first that reaches `min` contrast; otherwise the best one.
 */
export function pickReadable(bg, candidates = [], min = 4.5) {
  const p = parseHsl(bg);
  const hue = p ? p[0] : 0;
  const list = [...candidates.filter(Boolean), WHITE, `${hue} 40% 10%`];
  const hit = list.find((c) => contrastRatio(bg, c) >= min);
  if (hit) return hit;
  return list.reduce((best, c) =>
    contrastRatio(bg, c) > contrastRatio(bg, best) ? c : best
  );
}
