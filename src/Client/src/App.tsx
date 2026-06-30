import { FluentProvider, webLightTheme } from "@fluentui/react-components";
import { useState } from "react";
import { ConnectCallbackPage } from "./components/ConnectionManager/ConnectCallbackPage";
import { AppShell } from "./components/Layout/AppShell";
import { SessionProvider } from "./context/SessionContext";
import { TranslationProvider } from "./context/TranslationContext";

/**
 * Root component. Renders the OAuth callback landing page when the interactive login redirects back
 * to <c>/connect-callback</c>, otherwise renders the main application shell.
 */
export default function App() {
  const [isCallbackRoute, setIsCallbackRoute] = useState(window.location.pathname === "/connect-callback");

  const handleCallbackDone = () => {
    window.history.replaceState({}, "", "/");
    setIsCallbackRoute(false);
  };

  return (
    <FluentProvider theme={webLightTheme} style={{ height: "100vh" }}>
      <SessionProvider>
        {isCallbackRoute ? (
          <ConnectCallbackPage onDone={handleCallbackDone} />
        ) : (
          <TranslationProvider>
            <AppShell />
          </TranslationProvider>
        )}
      </SessionProvider>
    </FluentProvider>
  );
}
