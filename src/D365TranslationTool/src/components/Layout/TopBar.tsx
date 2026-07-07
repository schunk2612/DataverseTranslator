import { Text } from "@fluentui/react-components";
import { LanguageSelector } from "../TranslationGrid/LanguageSelector";

interface TopBarProps {
  connection: ToolBoxAPI.DataverseConnection | null;
}

/**
 * Application header showing the active Dataverse connection (managed entirely by the PPTB host) and
 * the target language selector.
 */
export function TopBar({ connection }: TopBarProps) {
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
        {connection ? (
          <>
            <Text>{connection.name}</Text>
            <Text size={200} style={{ color: "var(--colorNeutralForeground3)" }}>
              {connection.url}
            </Text>
            <LanguageSelector connectionId={connection.id} />
          </>
        ) : (
          <Text style={{ color: "var(--colorNeutralForeground3)" }}>Keine Verbindung ausgewählt</Text>
        )}
      </div>
    </header>
  );
}
