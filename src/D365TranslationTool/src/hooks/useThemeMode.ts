import { useEffect, useState } from "react";

/** The two UI theme modes the app maps to Fluent's `webLightTheme` / `webDarkTheme`. */
export type ThemeMode = "light" | "dark";

/**
 * Resolves the UI theme mode from the PPTB host when available, else from the OS preference.
 *
 * PPTB exposes `toolboxAPI.utils.getCurrentTheme()` but no theme-change event (see the `ToolBoxEvent`
 * union), so when the host API is present we read it once and re-read it on window `focus` to pick up a
 * host-side switch. When the API is absent (feature-detected, so `minAPI` stays put) we fall back to
 * `matchMedia('(prefers-color-scheme: dark)')` with a live listener.
 */
export function useThemeMode(): ThemeMode {
  const [mode, setMode] = useState<ThemeMode>("light");

  useEffect(() => {
    let cancelled = false;
    const utils = window.toolboxAPI?.utils;
    const getCurrentTheme = typeof utils?.getCurrentTheme === "function" ? utils.getCurrentTheme.bind(utils) : null;

    if (getCurrentTheme) {
      const read = () => {
        void getCurrentTheme()
          .then((theme) => {
            if (!cancelled) {
              setMode(theme);
            }
          })
          .catch(() => {
            /* keep the current mode if the host cannot report the theme */
          });
      };
      read();
      window.addEventListener("focus", read);
      return () => {
        cancelled = true;
        window.removeEventListener("focus", read);
      };
    }

    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!media) {
      return () => {
        cancelled = true;
      };
    }
    setMode(media.matches ? "dark" : "light");
    const listener = (event: MediaQueryListEvent) => setMode(event.matches ? "dark" : "light");
    media.addEventListener("change", listener);
    return () => {
      cancelled = true;
      media.removeEventListener("change", listener);
    };
  }, []);

  return mode;
}
