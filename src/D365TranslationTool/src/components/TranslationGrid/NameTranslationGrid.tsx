import {
  Input,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from "@fluentui/react-components";
import { useTranslation } from "../../context/TranslationContext";
import type { NameTranslationItemDto } from "../../types/translation";
import { nameTranslationKey } from "../../types/translationKeys";
import { CopyFromBaseButton, StatusDot, rowStatus, useGridStyles } from "./rowStatus";

/**
 * Editable grid for record names (forms or views). Each row shows a status dot, the record's type as
 * context and its name in the base language (read-only) and the selected target language (editable). The
 * names are localized per user language and saved via language impersonation (see formTranslationService).
 */
export function NameTranslationGrid({
  items,
  contextHeader,
  emptyMessage,
}: {
  items: NameTranslationItemDto[];
  contextHeader: string;
  emptyMessage: string;
}) {
  const styles = useGridStyles();
  const { isReadOnly, editRecordName, getRecordName } = useTranslation();

  if (items.length === 0) {
    return <div style={{ padding: "16px", color: "var(--colorNeutralForeground3)" }}>{emptyMessage}</div>;
  }

  return (
    <Table size="small" aria-label={contextHeader}>
      <TableHeader>
        <TableRow>
          <TableHeaderCell className={`${styles.headerCell} ${styles.statusCell}`} />
          <TableHeaderCell className={styles.headerCell}>{contextHeader}</TableHeaderCell>
          <TableHeaderCell className={styles.headerCell}>Name Default Language</TableHeaderCell>
          <TableHeaderCell className={styles.headerCell}>Name Selected Language</TableHeaderCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => {
          const value = getRecordName(item);
          const status = rowStatus(value, item.translatedLabel);
          const canCopy = !isReadOnly && item.defaultLabel !== "" && value !== item.defaultLabel;
          return (
            <TableRow key={nameTranslationKey(item)} className={status === "changed" ? styles.changedRow : undefined}>
              <TableCell className={styles.statusCell}>
                <StatusDot status={status} />
              </TableCell>
              <TableCell>{item.context}</TableCell>
              <TableCell>{item.defaultLabel}</TableCell>
              <TableCell>
                <div className={styles.valueCell}>
                  <Input
                    className={styles.valueInput}
                    readOnly={isReadOnly}
                    value={value}
                    onChange={(_, data) => editRecordName(item, data.value)}
                  />
                  {canCopy && <CopyFromBaseButton onCopy={() => editRecordName(item, item.defaultLabel)} />}
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
