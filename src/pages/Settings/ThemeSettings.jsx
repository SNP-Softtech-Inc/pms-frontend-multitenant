// ThemeSettings.jsx
// Self-contained — no props needed.
// Theme state lives in src/theme/themeEngine.js (initialised in main.jsx), so the
// chosen theme is applied on every page and survives refreshes and logins.
// All changes save automatically.

import { useState, useEffect, useCallback } from "react";
import {
  Check,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Type,
  Sun,
  Moon,
  Monitor,
  TriangleAlert,
} from "lucide-react";

import { useToastContext } from "../../context/ToastContext";
import {
  THEMES,
  LIGHT_THEME_IDS,
  DARK_THEME_IDS,
  LIGHT_DEFAULT,
  DARK_DEFAULT,
  FONT_OPTIONS,
  SCALE_OPTIONS,
} from "../../appTheme/themes.js";
import {
  loadPrefs,
  updatePrefs,
  subscribe,
  resolveTheme,
  applyPrefs,
  previewTheme,
  systemPrefersDark,
  DEFAULT_TYPOGRAPHY,
} from "../../appTheme/themeEngine.js";
import {
  hslToHex,
  hexToHsl,
  contrastRatio,
  pickReadable,
} from "../../appTheme/colorUtils.js";

// ─── Hooks ────────────────────────────────────────────────────────────────────

function useThemePrefs() {
  const [prefs, setPrefsState] = useState(loadPrefs);
  useEffect(() => subscribe(setPrefsState), []);
  return prefs;
}

function useSystemDark() {
  const [isDark, setIsDark] = useState(systemPrefersDark);
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!mq) return undefined;
    const onChange = (e) => setIsDark(e.matches);
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else mq.addListener(onChange);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", onChange);
      else mq.removeListener(onChange);
    };
  }, []);
  return isDark;
}

const hsl = (v) => (v ? `hsl(${v})` : undefined);

// ─── Shared Components ────────────────────────────────────────────────────────

const SettingsCard = ({ title, description, children }) => (
  <div className="rounded-xl border border-border bg-card text-card-foreground shadow-sm overflow-hidden">
    <div className="border-b border-border px-5 py-3.5">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      {description && (
        <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
      )}
    </div>
    <div className="p-5 space-y-4">{children}</div>
  </div>
);

const AutoSaveNote = () => (
  <p className="text-xs text-muted-foreground">
    Changes are saved automatically and kept until you change them.
  </p>
);

// ─── Appearance (Light / Dark / System) ───────────────────────────────────────

const MODE_OPTIONS = [
  { id: "light", label: "Light", icon: Sun, hint: "Always use a light theme" },
  { id: "dark", label: "Dark", icon: Moon, hint: "Always use a dark theme" },
  {
    id: "system",
    label: "System default",
    icon: Monitor,
    hint: "Match your device setting",
  },
];

function ModeSelector({ value, onChange }) {
  return (
    <div
      role="radiogroup"
      aria-label="Appearance"
      className="grid grid-cols-1 sm:grid-cols-3 gap-3"
    >
      {MODE_OPTIONS.map(({ id, label, icon: Icon, hint }) => {
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(id)}
            className={[
              "flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition-colors",
              active
                ? "border-primary bg-primary/10"
                : "border-border bg-card hover:bg-accent hover:text-accent-foreground",
            ].join(" ")}
          >
            <span
              className={[
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                active
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground",
              ].join(" ")}
            >
              <Icon className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-foreground">
                {label}
              </span>
              <span className="block text-xs text-muted-foreground">
                {hint}
              </span>
            </span>
            {active && <Check className="ml-auto h-4 w-4 text-primary" />}
          </button>
        );
      })}
    </div>
  );
}

// ─── Theme cards ──────────────────────────────────────────────────────────────

function MiniPreview({ vars }) {
  return (
    <div
      className="rounded-lg overflow-hidden border mb-2.5"
      style={{
        background: hsl(vars["--background"]),
        borderColor: hsl(vars["--border"]),
      }}
    >
      <div
        className="h-4 flex items-center gap-1 px-2"
        style={{
          background: hsl(vars["--card"]),
          borderBottom: `1px solid ${hsl(vars["--border"])}`,
        }}
      >
        <div
          className="rounded-full w-2 h-2"
          style={{ background: hsl(vars["--primary"]) }}
        />
      </div>
      <div className="p-2 flex items-end justify-between gap-2">
        <div className="flex flex-col gap-1 flex-1">
          <div
            className="h-2 w-3/4 rounded"
            style={{ background: hsl(vars["--foreground"]) }}
          />
          <div
            className="h-1.5 w-1/2 rounded"
            style={{ background: hsl(vars["--muted-foreground"]) }}
          />
        </div>
        <div
          className="h-3 w-6 rounded"
          style={{ background: hsl(vars["--primary"]) }}
        />
      </div>
    </div>
  );
}

function ThemeCard({ id, theme, isActive, badge, onSelect, onPreview, onPreviewEnd }) {
  const v = theme.vars;
  return (
    <button
      type="button"
      aria-pressed={isActive}
      onClick={() => onSelect(id)}
      onMouseEnter={() => onPreview(id)}
      onMouseLeave={onPreviewEnd}
      className={[
        "relative text-left rounded-xl border-2 p-3 w-full transition-all duration-150",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        isActive
          ? "border-primary shadow-md"
          : "border-border hover:border-primary/50 hover:shadow-sm",
      ].join(" ")}
      style={{ background: hsl(v["--card"]) }}
    >
      {isActive && (
        <span
          className="absolute top-2 right-2 flex items-center justify-center w-5 h-5 rounded-full"
          style={{ background: hsl(v["--primary"]) }}
        >
          <Check
            className="w-3 h-3"
            style={{ color: hsl(v["--primary-foreground"]) }}
          />
        </span>
      )}

      <MiniPreview vars={v} />

      <p
        className="text-xs font-semibold truncate"
        style={{ color: hsl(v["--card-foreground"]) }}
      >
        {theme.emoji} {theme.label}
      </p>
      <p
        className="text-[10px] mt-0.5 truncate"
        style={{ color: hsl(v["--muted-foreground"]) }}
      >
        {badge ?? theme.description}
      </p>
    </button>
  );
}

function ThemeGroup({ title, icon: Icon, ids, activeId, systemDefaultId, ...handlers }) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
        {title}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        {ids.map((id) => (
          <ThemeCard
            key={id}
            id={id}
            theme={THEMES[id]}
            isActive={activeId === id}
            badge={id === systemDefaultId ? "System default" : undefined}
            {...handlers}
          />
        ))}
      </div>
    </div>
  );
}

// ─── Typography Editor ────────────────────────────────────────────────────────

function TypographyEditor({ typography, onChange }) {
  const isDefault =
    typography.fontFamily === DEFAULT_TYPOGRAPHY.fontFamily &&
    typography.fontScale === DEFAULT_TYPOGRAPHY.fontScale;

  const selectClass =
    "w-full text-xs rounded-lg border border-input bg-background p-2 text-foreground focus:ring-2 focus:ring-ring focus:outline-none";

  return (
    <div className="border rounded-xl p-4 bg-secondary/40 border-border space-y-4">
      <div className="flex items-center gap-2 font-medium text-sm text-foreground">
        <Type className="w-4 h-4 text-primary" />
        <h4>Typography</h4>
        <span className="text-xs font-normal text-muted-foreground">
          (applies to every theme)
        </span>
        {!isDefault && (
          <button
            type="button"
            onClick={() => onChange(DEFAULT_TYPOGRAPHY)}
            className="ml-auto inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="theme-font" className="text-xs font-medium text-muted-foreground">
            Font family
          </label>
          <select
            id="theme-font"
            value={typography.fontFamily}
            onChange={(e) => onChange({ ...typography, fontFamily: e.target.value })}
            className={selectClass}
          >
            {FONT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="theme-scale" className="text-xs font-medium text-muted-foreground">
            Text size
          </label>
          <select
            id="theme-scale"
            value={typography.fontScale}
            onChange={(e) => onChange({ ...typography, fontScale: e.target.value })}
            className={selectClass}
          >
            {SCALE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="p-3 rounded-lg border bg-card border-border space-y-1.5">
        <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
          Preview
        </span>
        <h1 className="text-xl font-bold text-foreground">Heading example</h1>
        <p className="text-sm text-muted-foreground">
          Paragraph text example. Font and size changes apply across every page.
        </p>
      </div>
    </div>
  );
}

// ─── Custom Colour Editor ─────────────────────────────────────────────────────

// Picking one colour also updates the tokens that must stay in sync with it,
// and recalculates the text colour that sits on top so it stays readable.
const EDITABLE_VARS = [
  {
    key: "--primary",
    label: "Primary / buttons",
    linked: ["--ring", "--sidebar-primary", "--sidebar-ring"],
    textOn: ["--primary-foreground", "--sidebar-primary-foreground"],
  },
  { key: "--background", label: "Page background" },
  {
    key: "--card",
    label: "Cards, dialogs & menus",
    linked: ["--popover", "--sidebar-background"],
  },
  {
    key: "--secondary",
    label: "Secondary surfaces",
    linked: ["--muted"],
    textOn: ["--secondary-foreground"],
  },
  {
    key: "--accent",
    label: "Hover highlight",
    linked: ["--sidebar-accent"],
    textOn: ["--accent-foreground", "--sidebar-accent-foreground"],
  },
  { key: "--border", label: "Borders", linked: ["--input", "--sidebar-border"] },
  {
    key: "--foreground",
    label: "Main text",
    linked: ["--card-foreground", "--popover-foreground", "--sidebar-foreground"],
  },
  { key: "--muted-foreground", label: "Muted text" },
];

const READABILITY_CHECKS = [
  ["--foreground", "--background", "Main text on page background"],
  ["--card-foreground", "--card", "Text on cards & dialogs"],
  ["--muted-foreground", "--background", "Muted text on page background"],
  ["--muted-foreground", "--card", "Muted text on cards"],
  ["--primary-foreground", "--primary", "Button text"],
  ["--accent-foreground", "--accent", "Text on hover highlight"],
];

function CustomEditor({ vars, onPick }) {
  const problems = READABILITY_CHECKS.filter(
    ([fg, bg]) => contrastRatio(vars[fg], vars[bg]) < 4.5
  );

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {EDITABLE_VARS.map((item) => (
          <label
            key={item.key}
            className="flex items-center gap-3 rounded-lg border border-border bg-background px-3 py-2.5 cursor-pointer hover:bg-accent hover:text-accent-foreground transition-colors"
          >
            <span className="relative w-8 h-8 rounded-md overflow-hidden border-2 border-border shrink-0">
              <span
                className="block w-full h-full"
                style={{ background: hsl(vars[item.key]) }}
              />
              <input
                type="color"
                aria-label={item.label}
                className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                value={hslToHex(vars[item.key])}
                onChange={(e) => onPick(item, e.target.value)}
              />
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-medium truncate">
                {item.label}
              </span>
              <span className="block text-[10px] font-mono truncate text-muted-foreground">
                {hslToHex(vars[item.key])}
              </span>
            </span>
          </label>
        ))}
      </div>

      {problems.length > 0 && (
        <div className="flex gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-foreground">
          <TriangleAlert className="h-4 w-4 shrink-0 text-destructive" />
          <div>
            <p className="font-semibold">Some text may be hard to read:</p>
            <ul className="mt-1 list-disc pl-4 text-muted-foreground">
              {problems.map(([, , label]) => (
                <li key={label}>{label}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ThemeSettings() {
  const { showToast } = useToastContext();
  const prefs = useThemePrefs();
  const systemDark = useSystemDark();
  const [showAdvanced, setShowAdvanced] = useState(false);

  const resolved = resolveTheme(prefs, systemDark);
  const isSystem = prefs.mode === "system";
  const overrides = prefs.overrides[resolved.id];
  const isCustomised = !isSystem && !!overrides;

  // If the user leaves the page mid-hover, put the saved theme back.
  useEffect(() => () => applyPrefs(loadPrefs()), []);

  const handlePreview = useCallback(
    (id) => previewTheme(id, prefs.typography),
    [prefs.typography]
  );
  const handlePreviewEnd = useCallback(() => applyPrefs(loadPrefs()), []);

  const handleModeChange = (mode) => {
    if (mode === prefs.mode) return;
    updatePrefs({ mode });
  };

  const handleSelectTheme = (id) => {
    const { mode, label } = THEMES[id];
    if (prefs.mode === mode && prefs[mode] === id) return;
    updatePrefs((p) => ({ ...p, mode, [mode]: id }));
    showToast({
      title: "Theme saved",
      description: `${label} is now your ${mode} theme.`,
      type: "success",
    });
  };

  const handleTypography = (typography) => updatePrefs({ typography });

  const handlePickColour = (item, hex) => {
    const value = hexToHsl(hex);
    const id = resolved.id;
    const next = { ...resolved.vars, [item.key]: value };
    (item.linked ?? []).forEach((k) => {
      next[k] = value;
    });
    (item.textOn ?? []).forEach((k) => {
      next[k] = pickReadable(value, [resolved.vars[k], resolved.vars["--foreground"]]);
    });

    // Store only what differs from the preset.
    const base = THEMES[id].vars;
    const diff = Object.fromEntries(
      Object.entries(next).filter(([k, v]) => base[k] !== v)
    );
    updatePrefs((p) => ({ ...p, overrides: { ...p.overrides, [id]: diff } }));
  };

  const handleResetCustom = () => {
    const id = resolved.id;
    updatePrefs((p) => {
      const { [id]: _removed, ...rest } = p.overrides;
      return { ...p, overrides: rest };
    });
    showToast({
      title: "Colours reset",
      description: `${THEMES[id].label} is back to its original colours.`,
      type: "success",
    });
  };

  const activeLabel = `${THEMES[resolved.id].label}${isCustomised ? " (customised)" : ""}`;

  return (
    <div className="space-y-6">
      {/* Appearance */}
      <SettingsCard
        title="Appearance"
        description="Choose Light, Dark, or follow your device automatically."
      >
        <ModeSelector value={prefs.mode} onChange={handleModeChange} />
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>
            In use:{" "}
            <span className="font-semibold text-foreground">{activeLabel}</span>
          </span>
          {isSystem && (
            <span>
              Your device is set to {systemDark ? "dark" : "light"}, so{" "}
              {THEMES[systemDark ? DARK_DEFAULT : LIGHT_DEFAULT].label} is
              applied. System default always uses{" "}
              {THEMES[LIGHT_DEFAULT].label} (light) and{" "}
              {THEMES[DARK_DEFAULT].label} (dark).
            </span>
          )}
        </div>
        <AutoSaveNote />
      </SettingsCard>

      {/* Theme picker */}
      <SettingsCard
        title="Colour theme"
        description="Hover to preview, click to apply. Picking a theme switches to its Light or Dark mode."
      >
        <ThemeGroup
          title="Light themes"
          icon={Sun}
          ids={LIGHT_THEME_IDS}
          activeId={resolved.id}
          systemDefaultId={LIGHT_DEFAULT}
          onSelect={handleSelectTheme}
          onPreview={handlePreview}
          onPreviewEnd={handlePreviewEnd}
        />
        <ThemeGroup
          title="Dark themes"
          icon={Moon}
          ids={DARK_THEME_IDS}
          activeId={resolved.id}
          systemDefaultId={DARK_DEFAULT}
          onSelect={handleSelectTheme}
          onPreview={handlePreview}
          onPreviewEnd={handlePreviewEnd}
        />
      </SettingsCard>

      {/* Customisation */}
      <SettingsCard title="Customise">
        <div className="-mt-1">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            aria-expanded={showAdvanced}
            className="flex items-center gap-2 text-sm font-medium text-foreground hover:text-primary transition-colors"
          >
            {showAdvanced ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
            {showAdvanced ? "Hide" : "Show"} typography &amp; colour editor
          </button>
          <p className="text-xs text-muted-foreground mt-1">
            Fine-tune fonts and the colours of your current theme.
          </p>
        </div>

        {showAdvanced && (
          <div className="space-y-6">
            <TypographyEditor
              typography={prefs.typography}
              onChange={handleTypography}
            />

            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-foreground uppercase tracking-wider">
                  Colours — {THEMES[resolved.id].label}
                </span>
                {isCustomised && (
                  <button
                    type="button"
                    onClick={handleResetCustom}
                    className="ml-auto inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset to original
                  </button>
                )}
              </div>

              {isSystem ? (
                <p className="rounded-lg border border-border bg-secondary/40 p-3 text-xs text-muted-foreground">
                  System default always uses the standard light and dark
                  themes. Choose <span className="font-semibold text-foreground">Light</span> or{" "}
                  <span className="font-semibold text-foreground">Dark</span>{" "}
                  above to customise colours.
                </p>
              ) : (
                <CustomEditor vars={resolved.vars} onPick={handlePickColour} />
              )}
            </div>

            <AutoSaveNote />
          </div>
        )}
      </SettingsCard>
    </div>
  );
}
