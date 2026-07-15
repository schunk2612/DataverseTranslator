import { Spinner, Text, makeStyles, tokens } from "@fluentui/react-components";
import { useEffect } from "react";
import { useConnection } from "../../hooks/useConnection";
import { resetMetadataCache } from "../../services/dataverseService";
import { ExplorerTree } from "../TableExplorer/ExplorerTree";
import { TranslationTabs } from "../TranslationGrid/TranslationTabs";
import { TopBar } from "./TopBar";

const useStyles = makeStyles({
  root: {
    display: "flex",
    flexDirection: "column",
    height: "100vh",
  },
  center: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexGrow: 1,
  },
  body: {
    display: "flex",
    flexGrow: 1,
    overflow: "hidden",
  },
  sidebar: {
    width: "320px",
    borderRight: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    backgroundColor: tokens.colorNeutralBackground2,
  },
  main: {
    flexGrow: 1,
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
  },
});

/**
 * Main application layout: top bar (with the save/publish action), left explorer panel and the central
 * translation grid. The active Dataverse connection is managed entirely by the PPTB host.
 */
export function AppShell() {
  const styles = useStyles();
  const { connection, isLoading } = useConnection();

  // Cached organization metadata (base language) is only valid per connection.
  useEffect(() => {
    resetMetadataCache();
  }, [connection?.id]);

  return (
    <div className={styles.root}>
      <TopBar connection={connection} />

      {isLoading ? (
        <Spinner label="Loading connection..." className={styles.center} />
      ) : !connection ? (
        <div className={styles.center}>
          <Text size={400}>Please select a connection in the Power Platform ToolBox.</Text>
        </div>
      ) : (
        <div className={styles.body}>
          <aside className={styles.sidebar}>
            <ExplorerTree connectionId={connection.id} />
          </aside>
          <main className={styles.main}>
            <TranslationTabs />
          </main>
        </div>
      )}
    </div>
  );
}
