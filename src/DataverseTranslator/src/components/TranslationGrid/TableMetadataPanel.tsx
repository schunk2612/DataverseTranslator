import {
  Input,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Textarea,
  makeStyles,
  mergeClasses,
  tokens,
} from "@fluentui/react-components";
import { useTranslation } from "../../context/TranslationContext";
import type { TableMetadataDto, TableMetadataField } from "../../types/translation";
import { CopyFromBaseButton, StatusDot, rowStatus, useGridStyles } from "./rowStatus";

interface MetadataRow {
  field: TableMetadataField;
  label: string;
  defaultValue: string;
  translatedValue: string;
  multiline?: boolean;
}

const useStyles = makeStyles({
  fieldColumn: {
    width: "180px",
  },
  defaultCell: {
    whiteSpace: "pre-wrap",
  },
  // Like the shared valueCell, but top-aligned so the copy button sits next to the top of a tall Textarea.
  valueCellTop: {
    display: "flex",
    alignItems: "flex-start",
    gap: tokens.spacingHorizontalXS,
  },
});

/**
 * Editable panel for the table-level metadata: display name, plural (collection) name and description.
 * Rendered like the other translation grids (shared `rowStatus` helpers) — a status dot per row, sticky
 * header, changed-row highlight and a "copy from base language" action next to each editable field.
 */
export function TableMetadataPanel({ metadata }: { metadata: TableMetadataDto }) {
  const styles = useStyles();
  const gridStyles = useGridStyles();
  const { isReadOnly, editTableMetadata, getTableMetadataValue } = useTranslation();

  const rows: MetadataRow[] = [
    {
      field: "displayName",
      label: "Display name",
      defaultValue: metadata.defaultDisplayName,
      translatedValue: metadata.translatedDisplayName,
    },
    {
      field: "displayCollectionName",
      label: "Plural name",
      defaultValue: metadata.defaultCollectionName,
      translatedValue: metadata.translatedCollectionName,
    },
    {
      field: "description",
      label: "Description",
      defaultValue: metadata.defaultDescription,
      translatedValue: metadata.translatedDescription,
      multiline: true,
    },
  ];

  return (
    <Table size="small" aria-label="Table metadata">
      <TableHeader>
        <TableRow>
          <TableHeaderCell className={mergeClasses(gridStyles.headerCell, gridStyles.statusCell)} />
          <TableHeaderCell className={mergeClasses(gridStyles.headerCell, styles.fieldColumn)}>Field</TableHeaderCell>
          <TableHeaderCell className={gridStyles.headerCell}>Value Default Language</TableHeaderCell>
          <TableHeaderCell className={gridStyles.headerCell}>Value Selected Language</TableHeaderCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => {
          const value = getTableMetadataValue(row.field, row.translatedValue);
          const status = rowStatus(value, row.translatedValue);
          const canCopy = !isReadOnly && row.defaultValue !== "" && value !== row.defaultValue;
          return (
            <TableRow key={row.field} className={status === "changed" ? gridStyles.changedRow : undefined}>
              <TableCell className={gridStyles.statusCell}>
                <StatusDot status={status} />
              </TableCell>
              <TableCell className={styles.fieldColumn}>{row.label}</TableCell>
              <TableCell className={styles.defaultCell}>{row.defaultValue}</TableCell>
              <TableCell>
                <div className={row.multiline ? styles.valueCellTop : gridStyles.valueCell}>
                  {row.multiline ? (
                    <Textarea
                      className={gridStyles.valueInput}
                      readOnly={isReadOnly}
                      resize="vertical"
                      value={value}
                      onChange={(_, data) => editTableMetadata(row.field, data.value)}
                    />
                  ) : (
                    <Input
                      className={gridStyles.valueInput}
                      readOnly={isReadOnly}
                      value={value}
                      onChange={(_, data) => editTableMetadata(row.field, data.value)}
                    />
                  )}
                  {canCopy && <CopyFromBaseButton onCopy={() => editTableMetadata(row.field, row.defaultValue)} />}
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
