import { Text, makeStyles, tokens } from "@fluentui/react-components";
import { DocumentSearchRegular } from "@fluentui/react-icons";
import type { ReactNode } from "react";

const useStyles = makeStyles({
  root: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: tokens.spacingVerticalS,
    padding: tokens.spacingVerticalXXXL,
    color: tokens.colorNeutralForeground3,
    textAlign: "center",
  },
  icon: {
    fontSize: "32px",
    color: tokens.colorNeutralForeground4,
  },
});

/** A friendly empty/placeholder state: a muted icon above a short message. */
export function EmptyState({ message, icon }: { message: string; icon?: ReactNode }) {
  const styles = useStyles();
  return (
    <div className={styles.root}>
      <span className={styles.icon}>{icon ?? <DocumentSearchRegular />}</span>
      <Text size={300}>{message}</Text>
    </div>
  );
}
