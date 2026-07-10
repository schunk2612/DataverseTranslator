import {
  Input,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from "@fluentui/react-components";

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
 * Editable grid showing "Logical name", "Name Default Language" and "Name Selected Language" for a
 * list of translatable items. Edits are written back via {@link TranslationDataGridProps.onEdit} and
 * read back via {@link TranslationDataGridProps.getEditedValue}, so the grid itself holds no edit state.
 */
export function TranslationDataGrid<T>({
  rows,
  getEditedValue,
  onEdit,
  emptyMessage,
  readOnly,
}: TranslationDataGridProps<T>) {
  if (rows.length === 0) {
    return <div style={{ padding: "16px", color: "var(--colorNeutralForeground3)" }}>{emptyMessage}</div>;
  }

  return (
    <Table size="small" aria-label="Translations">
      <TableHeader>
        <TableRow>
          <TableHeaderCell>Logical name</TableHeaderCell>
          <TableHeaderCell>Name Default Language</TableHeaderCell>
          <TableHeaderCell>Name Selected Language</TableHeaderCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.key}>
            <TableCell>{row.logicalName}</TableCell>
            <TableCell>{row.defaultLabel}</TableCell>
            <TableCell>
              <Input
                style={{ width: "100%" }}
                readOnly={readOnly}
                value={getEditedValue(row.key, row.translatedLabel)}
                onChange={(_, data) => onEdit(row.original, data.value)}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
