import { Button, Tooltip, makeStyles, mergeClasses, tokens } from "@fluentui/react-components";
import { CircleFilled, CopyRegular } from "@fluentui/react-icons";

/** Per-row translation status derived read-only from the current vs. the loaded value. */
export type RowStatus = "open" | "translated" | "changed";

/**
 * Derives a row's status: "changed" when the current (edited) value differs from the loaded value,
 * otherwise "translated" when non-empty, else "open".
 */
export function rowStatus(currentValue: string, loadedValue: string): RowStatus {
  if (currentValue !== loadedValue) {
    return "changed";
  }
  return currentValue.trim() === "" ? "open" : "translated";
}

const useStyles = makeStyles({
  dot: {
    fontSize: tokens.fontSizeBase200,
    verticalAlign: "middle",
  },
  open: {
    color: tokens.colorNeutralForeground4,
  },
  translated: {
    color: tokens.colorPaletteGreenForeground1,
  },
  changed: {
    color: tokens.colorBrandForeground1,
  },
  // Shared grid styles.
  headerCell: {
    position: "sticky",
    top: 0,
    zIndex: 1,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  statusCell: {
    width: "36px",
    textAlign: "center",
  },
  changedRow: {
    backgroundColor: tokens.colorNeutralBackground2Hover,
    boxShadow: `inset ${tokens.spacingHorizontalXXS} 0 0 0 ${tokens.colorBrandStroke1}`,
  },
  valueCell: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
  },
  valueInput: {
    flexGrow: 1,
  },
});

/** Shared classes for sticky headers, status cell, changed-row highlight and value cells. */
export function useGridStyles() {
  return useStyles();
}

const STATUS_LABEL: Record<RowStatus, string> = {
  open: "Not translated",
  translated: "Translated",
  changed: "Changed (unsaved)",
};

/** A small colored dot indicating a row's translation status. */
export function StatusDot({ status }: { status: RowStatus }) {
  const styles = useStyles();
  const colorClass = status === "translated" ? styles.translated : status === "changed" ? styles.changed : styles.open;
  return (
    <Tooltip content={STATUS_LABEL[status]} relationship="label">
      <CircleFilled className={mergeClasses(styles.dot, colorClass)} aria-label={STATUS_LABEL[status]} />
    </Tooltip>
  );
}

/** A subtle per-field action that copies the base-language value into the target field via `onCopy`. */
export function CopyFromBaseButton({ onCopy, disabled }: { onCopy: () => void; disabled?: boolean }) {
  return (
    <Tooltip content="Copy from base language" relationship="label">
      <Button
        appearance="subtle"
        size="small"
        icon={<CopyRegular />}
        disabled={disabled}
        onClick={onCopy}
        aria-label="Copy from base language"
      />
    </Tooltip>
  );
}
