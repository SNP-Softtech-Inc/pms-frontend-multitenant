// MuiThemeBridge.js
// Wraps the app in an MUI ThemeProvider whose palette follows the active
// app theme (rebuilt whenever the theme or light/dark mode changes).

import { useMemo } from "react";
import { ThemeProvider, CssBaseline } from "@mui/material";
import { buildMuiTheme } from "../theme";
import { useThemeMode } from "./useThemeMode.js";

export default function MuiThemeBridge({ children }) {
  const { id, mode, vars } = useThemeMode();
  // `id` and the vars object identity change together with every save.
  const muiTheme = useMemo(() => buildMuiTheme(mode, vars), [id, mode, vars]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <ThemeProvider theme={muiTheme}>
      <CssBaseline enableColorScheme />
      {children}
    </ThemeProvider>
  );
}
