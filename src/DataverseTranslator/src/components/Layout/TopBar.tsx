import { Text, Tooltip, makeStyles, tokens } from "@fluentui/react-components";
import { LocalLanguageRegular } from "@fluentui/react-icons";
import { LanguageSelector } from "../TranslationGrid/LanguageSelector";
import { SaveAndPublishButton } from "./SaveAndPublishButton";

interface TopBarProps {
  connection: ToolBoxAPI.DataverseConnection | null;
}

const useStyles = makeStyles({
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacingHorizontalL,
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalL}`,
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  brand: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
    flexShrink: 0,
  },
  brandIcon: {
    fontSize: "22px",
    color: tokens.colorBrandForeground1,
    display: "flex",
  },
  right: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalL,
    minWidth: 0,
  },
  chip: {
    display: "inline-flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    padding: `${tokens.spacingVerticalXXS} ${tokens.spacingHorizontalS}`,
    borderRadius: tokens.borderRadiusCircular,
    backgroundColor: tokens.colorNeutralBackground3,
    maxWidth: "240px",
  },
  dot: {
    width: "8px",
    height: "8px",
    borderRadius: tokens.borderRadiusCircular,
    flexShrink: 0,
  },
  dotOnline: {
    backgroundColor: tokens.colorPaletteGreenBackground3,
  },
  dotOffline: {
    backgroundColor: tokens.colorNeutralForeground4,
  },
  chipName: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
});

/**
 * Application header: the tool title, the active Dataverse connection (as a compact status chip managed
 * by the PPTB host), the base → target language direction and the Save & Publish action.
 */
export function TopBar({ connection }: TopBarProps) {
  const styles = useStyles();

  return (
    <header className={styles.header}>
      <div className={styles.brand}>
        <span className={styles.brandIcon}>
          <LocalLanguageRegular />
        </span>
        <Text weight="semibold" size={500}>
          Dataverse Translator
        </Text>
      </div>

      <div className={styles.right}>
        {connection ? (
          <>
            <Tooltip content={connection.url} relationship="label">
              <span className={styles.chip}>
                <span className={`${styles.dot} ${styles.dotOnline}`} />
                <Text size={200} className={styles.chipName}>
                  {connection.name}
                </Text>
              </span>
            </Tooltip>
            <LanguageSelector connectionId={connection.id} />
          </>
        ) : (
          <span className={styles.chip}>
            <span className={`${styles.dot} ${styles.dotOffline}`} />
            <Text size={200} className={styles.chipName}>
              No connection
            </Text>
          </span>
        )}
        <SaveAndPublishButton />
      </div>
    </header>
  );
}
