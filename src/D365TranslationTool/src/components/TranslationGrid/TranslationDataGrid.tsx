import {
  Input,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from "@fluentui/react-components";
import { CopyFromBaseButton, StatusDot, rowStatus, useGridStyles } from "./rowStatus";

/** A row normalized for display in the {@link TranslationDataGrid}, regardless of its source category. */
export interface TranslationGridRow<T> {
  key: string;
  logicalName: string;
  defaultLabel: string;
  translatedLabel: string;
  original: T;
}

interface TranslationDataGridProps<T> {
  rows: TranslationGridRow<T>[];
  getEditedValue: (key: string, fallback: string) => string;
  onEdit: (original: T, text: string) => void;
  emptyMessage: string;
  readOnly?: boolean;
}

/**
 * Editable grid showing a status dot, "Logical name", "Name Default Language" and "Name Selected
 * Language" for a list of translatable items. Edits are written back via
 * {@link TranslationDataGridProps.onEdit} and read back via {@link TranslationDataGridProps.getEditedValue},
 * so the grid itself holds no edit state.
 */
export function TranslationDataGrid<T>({
  rows,
  getEditedValue,
  onEdit,
  emptyMessage,
  readOnly,
}: TranslationDataGridProps<T>) {
  const styles = useGridStyles();

  if (rows.length === 0) {
    return <div style={{ padding: "16px", color: "var(--colorNeutralForeground3)" }}>{emptyMessage}</div>;
  }

  return (
    <Table size="small" aria-label="Translations">
      <TableHeader>
        <TableRow>
          <TableHeaderCell className={`${styles.headerCell} ${styles.statusCell}`} />
          <TableHeaderCell className={styles.headerCell}>Logical name</TableHeaderCell>
          <TableHeaderCell className={styles.headerCell}>Name Default Language</TableHeaderCell>
          <TableHeaderCell className={styles.headerCell}>Name Selected Language</TableHeaderCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => {
          const value = getEditedValue(row.key, row.translatedLabel);
          const status = rowStatus(value, row.translatedLabel);
          const canCopy = !readOnly && row.defaultLabel !== "" && value !== row.defaultLabel;
          return (
            <TableRow key={row.key} className={status === "changed" ? styles.changedRow : undefined}>
              <TableCell className={styles.statusCell}>
                <StatusDot status={status} />
              </TableCell>
              <TableCell>{row.logicalName}</TableCell>
              <TableCell>{row.defaultLabel}</TableCell>
              <TableCell>
                <div className={styles.valueCell}>
                  <Input
                    className={styles.valueInput}
                    readOnly={readOnly}
                    value={value}
                    onChange={(_, data) => onEdit(row.original, data.value)}
                  />
                  {canCopy && <CopyFromBaseButton onCopy={() => onEdit(row.original, row.defaultLabel)} />}
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
