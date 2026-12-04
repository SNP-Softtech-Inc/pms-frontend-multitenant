// useThemeMode.js
// React hook: the theme currently in use ({ id, mode, vars, prefs }).
// Re-renders when the user changes theme or, in "System default", when the
// operating system switches between light and dark.

import { useEffect, useState } from "react";
import { loadPrefs, resolveTheme, subscribe } from "./themeEngine.js";

function snapshot(prefs = loadPrefs()) {
  const { id, mode, vars } = resolveTheme(prefs);
  return { id, mode, vars, prefs };
}

export function useThemeMode() {
  const [state, setState] = useState(snapshot);
  useEffect(() => subscribe((prefs) => setState(snapshot(prefs))), []);
  return state;
}
