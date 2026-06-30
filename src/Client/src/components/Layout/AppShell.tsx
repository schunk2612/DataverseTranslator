import { Text } from "@fluentui/react-components";
import { useSession } from "../../context/SessionContext";
import { ExplorerTree } from "../TableExplorer/ExplorerTree";
import { TranslationTabs } from "../TranslationGrid/TranslationTabs";
import { SaveAndPublishButton } from "./SaveAndPublishButton";
import { TopBar } from "./TopBar";

/**
 * Main application layout: top bar, left explorer panel (with the save/publish action above it) and
 * the central translation grid.
 */
export function AppShell() {
  const { session } = useSession();

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
      <TopBar />

      {!session ? (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", flex: 1 }}>
          <Text size={400}>Bitte zunächst eine Verbindung zu Dynamics 365 herstellen.</Text>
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
              <ExplorerTree />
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
