import { Button, Text } from "@fluentui/react-components";
import { PlugConnectedRegular, PlugDisconnectedRegular } from "@fluentui/react-icons";
import { useState } from "react";
import { dataverseApiClient } from "../../api/dataverseApiClient";
import { useSession } from "../../context/SessionContext";
import { ConnectDialog } from "../ConnectionManager/ConnectDialog";
import { LanguageSelector } from "../TranslationGrid/LanguageSelector";

/**
 * Application header showing the connection status, the connect/disconnect action and the target
 * language selector.
 */
export function TopBar() {
  const { session, clearSession } = useSession();
  const [dialogOpen, setDialogOpen] = useState(false);

  const handleDisconnect = async () => {
    if (session) {
      await dataverseApiClient.disconnect(session.sessionId);
    }
    clearSession();
  };

  return (
    <header
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "8px 16px",
        borderBottom: "1px solid var(--colorNeutralStroke2)",
      }}
    >
      <Text weight="semibold" size={500}>
        D365 Translation
      </Text>

      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        {session ? (
          <>
            {session.organizationName && <Text>{session.organizationName}</Text>}
            <LanguageSelector />
            <Button icon={<PlugDisconnectedRegular />} onClick={() => void handleDisconnect()}>
              Trennen
            </Button>
          </>
        ) : (
          <Button appearance="primary" icon={<PlugConnectedRegular />} onClick={() => setDialogOpen(true)}>
            Verbinden
          </Button>
        )}
      </div>

      <ConnectDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </header>
  );
}
