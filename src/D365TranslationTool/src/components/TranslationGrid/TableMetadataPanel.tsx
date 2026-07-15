import {
  Input,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Textarea,
} from "@fluentui/react-components";
import { useTranslation } from "../../context/TranslationContext";
import type { TableMetadataDto, TableMetadataField } from "../../types/translation";

interface MetadataRow {
  field: TableMetadataField;
  label: string;
  defaultValue: string;
  translatedValue: string;
  multiline?: boolean;
}

/**
 * Editable panel for the table-level metadata: display name, plural (collection) name and description.
 * Rendered like the Columns tab — the base-language value is shown as read-only text next to an editable
 * input for the selected target language.
 */
export function TableMetadataPanel({ metadata }: { metadata: TableMetadataDto }) {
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
          <TableHeaderCell style={{ width: "180px" }}>Field</TableHeaderCell>
          <TableHeaderCell>Value Default Language</TableHeaderCell>
          <TableHeaderCell>Value Selected Language</TableHeaderCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.field}>
            <TableCell>{row.label}</TableCell>
            <TableCell style={{ whiteSpace: "pre-wrap" }}>{row.defaultValue}</TableCell>
            <TableCell>
              {row.multiline ? (
                <Textarea
                  style={{ width: "100%" }}
                  readOnly={isReadOnly}
                  resize="vertical"
                  value={getTableMetadataValue(row.field, row.translatedValue)}
                  onChange={(_, data) => editTableMetadata(row.field, data.value)}
                />
              ) : (
                <Input
                  style={{ width: "100%" }}
                  readOnly={isReadOnly}
                  value={getTableMetadataValue(row.field, row.translatedValue)}
                  onChange={(_, data) => editTableMetadata(row.field, data.value)}
                />
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
