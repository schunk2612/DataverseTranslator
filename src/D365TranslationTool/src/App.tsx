import { FluentProvider, webLightTheme } from "@fluentui/react-components";
import { AppShell } from "./components/Layout/AppShell";
import { TranslationProvider } from "./context/TranslationContext";

/** Root component of the D365 Translation PPTB tool. */
export default function App() {
  return (
    <FluentProvider theme={webLightTheme} style={{ height: "100vh" }}>
      <TranslationProvider>
        <AppShell />
      </TranslationProvider>
    </FluentProvider>
  );
}
