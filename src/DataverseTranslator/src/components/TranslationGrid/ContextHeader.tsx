import { ProgressBar, Text, makeStyles, tokens } from "@fluentui/react-components";
import { ArrowRightRegular } from "@fluentui/react-icons";
import type { CategoryCount } from "./translationCounts";

const useStyles = makeStyles({
  root: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacingHorizontalXL,
    padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground2,
  },
  identity: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalXXS,
    minWidth: 0,
  },
  titleRow: {
    display: "flex",
    alignItems: "baseline",
    gap: tokens.spacingHorizontalS,
    minWidth: 0,
  },
  title: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  technical: {
    color: tokens.colorNeutralForeground3,
    whiteSpace: "nowrap",
  },
  direction: {
    display: "inline-flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    color: tokens.colorNeutralForeground3,
  },
  arrow: {
    fontSize: tokens.fontSizeBase200,
  },
  progress: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalXS,
    minWidth: "200px",
    maxWidth: "300px",
    flexShrink: 0,
  },
  progressLabel: {
    display: "flex",
    justifyContent: "space-between",
    gap: tokens.spacingHorizontalM,
  },
});

/**
 * Context header shown above the tabs: the selected object (display + technical name), the translation
 * direction and an overall "translated X / Y" progress bar. All values are read-only, derived from the
 * already-loaded translation set — no network calls.
 */
export function ContextHeader({
  title,
  technicalName,
  targetLanguage,
  count,
}: {
  title: string;
  technicalName: string;
  targetLanguage: string;
  count: CategoryCount;
}) {
  const styles = useStyles();
  const ratio = count.total > 0 ? count.translated / count.total : 0;
  const complete = count.total > 0 && count.translated === count.total;

  return (
    <div className={styles.root}>
      <div className={styles.identity}>
        <div className={styles.titleRow}>
          <Text weight="semibold" size={400} className={styles.title}>
            {title}
          </Text>
          <Text size={200} className={styles.technical}>
            {technicalName}
          </Text>
        </div>
        <span className={styles.direction}>
          <Text size={200}>Translating to</Text>
          <ArrowRightRegular className={styles.arrow} />
          <Text size={200} weight="semibold">
            {targetLanguage}
          </Text>
        </span>
      </div>

      <div className={styles.progress}>
        <div className={styles.progressLabel}>
          <Text size={200}>Translated</Text>
          <Text size={200} weight="semibold">
            {count.translated} / {count.total}
          </Text>
        </div>
        <ProgressBar value={ratio} thickness="large" color={complete ? "success" : "brand"} />
      </div>
    </div>
  );
}
