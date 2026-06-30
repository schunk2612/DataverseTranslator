import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  DialogTrigger,
  Field,
  Input,
  MessageBar,
  MessageBarBody,
  Spinner,
  Tab,
  TabList,
  Textarea,
  type SelectTabData,
  type SelectTabEvent,
} from "@fluentui/react-components";
import { useState } from "react";
import { ApiError, dataverseApiClient } from "../../api/dataverseApiClient";
import { useSession } from "../../context/SessionContext";
import type { ConnectionAuthMode } from "../../types/connection";

type ConnectTab = ConnectionAuthMode | "CurrentUser";

interface ConnectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Dialog that lets the user establish a Dataverse connection using one of the three supported modes:
 * the interactive "current user" login, an application (client credentials) registration, or a raw
 * connection string.
 */
export function ConnectDialog({ open, onOpenChange }: ConnectDialogProps) {
  const { setSession } = useSession();
  const [tab, setTab] = useState<ConnectTab>("CurrentUser");
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [currentUserUrl, setCurrentUserUrl] = useState("");
  const [appUrl, setAppUrl] = useState("");
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [tenantId, setTenantId] = useState("");
  const [connectionString, setConnectionString] = useState("");

  const handleTabSelect = (_event: SelectTabEvent, data: SelectTabData) => {
    setTab(data.value as ConnectTab);
    setError(null);
  };

  const handleCurrentUserConnect = () => {
    if (!currentUserUrl.trim()) {
      setError("Bitte eine Umgebungs-URL angeben.");
      return;
    }
    window.location.href = dataverseApiClient.buildInteractiveLoginUrl(currentUserUrl.trim());
  };

  const handleApplicationUserConnect = async () => {
    setIsConnecting(true);
    setError(null);
    try {
      const response = await dataverseApiClient.connect({
        authMode: "ApplicationUser",
        url: appUrl.trim(),
        clientId: clientId.trim(),
        clientSecret,
        tenantId: tenantId.trim(),
      });
      setSession(response);
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Die Verbindung konnte nicht hergestellt werden.");
    } finally {
      setIsConnecting(false);
    }
  };

  const handleConnectionStringConnect = async () => {
    setIsConnecting(true);
    setError(null);
    try {
      const response = await dataverseApiClient.connect({
        authMode: "ConnectionString",
        connectionString,
      });
      setSession(response);
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Die Verbindung konnte nicht hergestellt werden.");
    } finally {
      setIsConnecting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(_, data) => onOpenChange(data.open)}>
      <DialogSurface>
        <DialogBody>
          <DialogTitle>Mit Dynamics 365 verbinden</DialogTitle>
          <DialogContent>
            <TabList selectedValue={tab} onTabSelect={handleTabSelect}>
              <Tab value="CurrentUser">Aktueller User</Tab>
              <Tab value="ApplicationUser">Application User</Tab>
              <Tab value="ConnectionString">Connection String</Tab>
            </TabList>

            <div style={{ marginTop: "16px", display: "flex", flexDirection: "column", gap: "12px" }}>
              {tab === "CurrentUser" && (
                <Field label="Umgebungs-URL" hint="z. B. https://contoso.crm4.dynamics.com">
                  <Input
                    value={currentUserUrl}
                    onChange={(_, data) => setCurrentUserUrl(data.value)}
                    placeholder="https://contoso.crm4.dynamics.com"
                  />
                </Field>
              )}

              {tab === "ApplicationUser" && (
                <>
                  <Field label="Umgebungs-URL">
                    <Input value={appUrl} onChange={(_, data) => setAppUrl(data.value)} />
                  </Field>
                  <Field label="Tenant ID">
                    <Input value={tenantId} onChange={(_, data) => setTenantId(data.value)} />
                  </Field>
                  <Field label="Client ID">
                    <Input value={clientId} onChange={(_, data) => setClientId(data.value)} />
                  </Field>
                  <Field label="Client Secret">
                    <Input type="password" value={clientSecret} onChange={(_, data) => setClientSecret(data.value)} />
                  </Field>
                </>
              )}

              {tab === "ConnectionString" && (
                <Field label="Connection String">
                  <Textarea
                    value={connectionString}
                    onChange={(_, data) => setConnectionString(data.value)}
                    rows={4}
                  />
                </Field>
              )}

              {error && (
                <MessageBar intent="error">
                  <MessageBarBody>{error}</MessageBarBody>
                </MessageBar>
              )}
            </div>
          </DialogContent>
          <DialogActions>
            <DialogTrigger disableButtonEnhancement>
              <Button appearance="secondary">Abbrechen</Button>
            </DialogTrigger>
            {tab === "CurrentUser" && (
              <Button appearance="primary" onClick={handleCurrentUserConnect}>
                Anmelden
              </Button>
            )}
            {tab === "ApplicationUser" && (
              <Button appearance="primary" onClick={() => void handleApplicationUserConnect()} disabled={isConnecting}>
                {isConnecting ? <Spinner size="tiny" /> : "Verbinden"}
              </Button>
            )}
            {tab === "ConnectionString" && (
              <Button
                appearance="primary"
                onClick={() => void handleConnectionStringConnect()}
                disabled={isConnecting}
              >
                {isConnecting ? <Spinner size="tiny" /> : "Verbinden"}
              </Button>
            )}
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
