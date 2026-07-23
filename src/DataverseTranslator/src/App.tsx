import { FluentProvider, Toaster, webDarkTheme, webLightTheme } from "@fluentui/react-components";
import { AppShell } from "./components/Layout/AppShell";
import { TranslationProvider } from "./context/TranslationContext";
import { useThemeMode } from "./hooks/useThemeMode";
import { APP_TOASTER_ID } from "./toaster";

/** Root component of the Dataverse Translator PPTB tool. */
export default function App() {
  const mode = useThemeMode();

  return (
    <FluentProvider theme={mode === "dark" ? webDarkTheme : webLightTheme} style={{ height: "100vh" }}>
      <TranslationProvider>
        <AppShell />
      </TranslationProvider>
      {/* Mounted inside the FluentProvider so the toast portal stays within the PPTB iframe (P3). */}
      <Toaster toasterId={APP_TOASTER_ID} />
    </FluentProvider>
  );
}
