import { useCallback, useEffect, useState } from "react";

/**
 * Tracks the PPTB host's currently active Dataverse connection and keeps it in sync with
 * `connection:created`/`connection:updated`/`connection:deleted` platform events. PPTB manages all
 * connections centrally, so this tool never presents its own connection UI.
 */
export function useConnection(): {
  connection: ToolBoxAPI.DataverseConnection | null;
  isLoading: boolean;
} {
  const [connection, setConnection] = useState<ToolBoxAPI.DataverseConnection | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshConnection = useCallback(async () => {
    try {
      const active = await window.toolboxAPI.connections.getActiveConnection();
      setConnection(active);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshConnection();

    const handler = (_event: unknown, payload: ToolBoxAPI.ToolBoxEventPayload) => {
      if (
        payload.event === "connection:created" ||
        payload.event === "connection:updated" ||
        payload.event === "connection:deleted"
      ) {
        void refreshConnection();
      }
    };

    window.toolboxAPI.events.on(handler);
    return () => window.toolboxAPI.events.off(handler);
  }, [refreshConnection]);

  return { connection, isLoading };
}
