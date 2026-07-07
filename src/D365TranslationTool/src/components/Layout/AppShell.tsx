import { Spinner, Text } from "@fluentui/react-components";
import { useEffect } from "react";
import { useConnection } from "../../hooks/useConnection";
import { resetMetadataCache } from "../../services/dataverseService";
import { ExplorerTree } from "../TableExplorer/ExplorerTree";
import { TranslationTabs } from "../TranslationGrid/TranslationTabs";
import { SaveAndPublishButton } from "./SaveAndPublishButton";
import { TopBar } from "./TopBar";

/**
 * Main application layout: top bar, left explorer panel (with the save/publish action above it) and
 * the central translation grid. The active Dataverse connection is managed entirely by the PPTB host.
 */
export function AppShell() {
  const { connection, isLoading } = useConnection();

  // Cached organization metadata (base language) is only valid per connection.
  useEffect(() => {
    resetMetadataCache();
  }, [connection?.id]);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
      <TopBar connection={connection} />

      {isLoading ? (
        <Spinner label="Verbindung wird geladen..." style={{ flex: 1 }} />
      ) : !connection ? (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", flex: 1 }}>
          <Text size={400}>Bitte in der Power Platform ToolBox eine Verbindung auswählen.</Text>
        </div>
      ) : (
        <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
          <aside
            style={{
              width: "320px",
              borderRight: "1px solid var(--colorNeutralStroke2)",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            <div style={{ padding: "12px", borderBottom: "1px solid var(--colorNeutralStroke2)" }}>
              <SaveAndPublishButton />
            </div>
            <div style={{ flex: 1, overflow: "hidden" }}>
              <ExplorerTree connectionId={connection.id} />
            </div>
          </aside>

          <main style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
            <TranslationTabs />
          </main>
        </div>
      )}
    </div>
  );
}
