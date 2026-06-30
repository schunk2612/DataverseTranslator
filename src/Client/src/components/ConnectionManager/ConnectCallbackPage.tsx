import { MessageBar, MessageBarBody, Spinner } from "@fluentui/react-components";
import { useEffect, useState } from "react";
import { ApiError, dataverseApiClient } from "../../api/dataverseApiClient";
import { useSession } from "../../context/SessionContext";

/**
 * Landing page the backend redirects to after the interactive "Aktueller User" login completes. Reads
 * the session id (or error) from the query string, resolves the connection details and stores them in
 * the {@link useSession} context, then returns to the main application.
 */
export function ConnectCallbackPage({ onDone }: { onDone: () => void }) {
  const { setSession } = useSession();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("sessionId");
    const callbackError = params.get("error");

    if (callbackError) {
      setError(callbackError);
      return;
    }

    if (!sessionId) {
      setError("Es wurde keine Sitzungs-ID zurückgegeben.");
      return;
    }

    dataverseApiClient
      .getStatus(sessionId)
      .then((status) => {
        setSession({ ...status, sessionId });
        onDone();
      })
      .catch((err: unknown) => {
        setError(err instanceof ApiError ? err.message : "Die Verbindung konnte nicht abgeschlossen werden.");
      });
  }, [setSession, onDone]);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "16px", padding: "48px" }}>
      {error ? (
        <MessageBar intent="error">
          <MessageBarBody>{error}</MessageBarBody>
        </MessageBar>
      ) : (
        <>
          <Spinner label="Anmeldung wird abgeschlossen..." />
        </>
      )}
    </div>
  );
}
