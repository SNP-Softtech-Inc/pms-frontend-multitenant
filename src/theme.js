import { createTheme } from "@mui/material/styles";
import { THEMES, LIGHT_DEFAULT } from "./appTheme/themes.js";
import { hslToHex } from "./appTheme/colorUtils.js";

// Builds the MUI theme from the active app theme so MUI components
// (dialogs, menus, text fields, date pickers, data grids…) match the
// Tailwind/shadcn parts of the app in every light and dark theme.
// Used by <MuiThemeBridge /> in src/appTheme/MuiThemeBridge.js.
export function buildMuiTheme(mode = "light", vars = THEMES[LIGHT_DEFAULT].vars) {
  const c = (key) => hslToHex(vars[key]);
  const isDark = mode === "dark";

  return createTheme({
    palette: {
      mode,
      primary: { main: c("--primary"), contrastText: c("--primary-foreground") },
      secondary: { main: isDark ? "#a78bfa" : "#7c3aed" },
      error: { main: c("--destructive"), contrastText: c("--destructive-foreground") },
      success: { main: c("--success"), contrastText: c("--success-foreground") },
      warning: { main: c("--warning"), contrastText: c("--warning-foreground") },
      background: { default: c("--background"), paper: c("--card") },
      text: { primary: c("--foreground"), secondary: c("--muted-foreground") },
      divider: c("--border"),
    },

    typography: {
      fontFamily: "var(--font-family), 'Inter', sans-serif",
      h6: { fontWeight: 600 },
      body2: { fontSize: "0.875rem" },
    },

    shape: { borderRadius: 10 },

    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: { fontFamily: "var(--font-family), 'Inter', sans-serif" },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: { borderRadius: 8, textTransform: "none", fontWeight: 500 },
        },
      },
      MuiPaper: {
        styleOverrides: {
          // MUI adds a white gradient overlay to dark-mode paper; remove it so
          // surfaces use exactly the theme's card colour.
          root: { borderRadius: 12, backgroundImage: "none" },
        },
      },
      MuiPopover: {
        styleOverrides: {
          paper: { backgroundColor: c("--popover"), color: c("--popover-foreground") },
        },
      },
      MuiMenu: {
        styleOverrides: {
          paper: { backgroundColor: c("--popover"), color: c("--popover-foreground") },
        },
      },
      MuiMenuItem: {
        styleOverrides: {
          root: {
            "&:hover": { backgroundColor: c("--accent"), color: c("--accent-foreground") },
          },
        },
      },
      MuiDrawer: {
        styleOverrides: {
          paper: { borderRight: `1px solid ${c("--border")}` },
        },
      },
      MuiListItemButton: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            "&:hover": { backgroundColor: c("--accent"), color: c("--accent-foreground") },
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          notchedOutline: { borderColor: c("--input") },
        },
      },
      MuiTooltip: {
        styleOverrides: {
          tooltip: { backgroundColor: c("--foreground"), color: c("--background") },
        },
      },
      MuiTextField: {
        defaultProps: { size: "small" },
      },
    },
  });
}

// Kept for any code that still imports the static theme.
export const theme = buildMuiTheme();
