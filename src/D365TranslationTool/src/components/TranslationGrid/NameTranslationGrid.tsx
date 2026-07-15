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

/**
 * Editable grid for record names (forms or views). Each row shows the record's type as context plus its
 * name in the base language (read-only) and the selected target language (editable). The names are
 * localized per user language and saved via language impersonation (see formTranslationService).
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
  const { isReadOnly, editRecordName, getRecordName } = useTranslation();

  if (items.length === 0) {
    return <div style={{ padding: "16px", color: "var(--colorNeutralForeground3)" }}>{emptyMessage}</div>;
  }

  return (
    <Table size="small" aria-label={contextHeader}>
      <TableHeader>
        <TableRow>
          <TableHeaderCell style={{ width: "160px" }}>{contextHeader}</TableHeaderCell>
          <TableHeaderCell>Name Default Language</TableHeaderCell>
          <TableHeaderCell>Name Selected Language</TableHeaderCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <TableRow key={nameTranslationKey(item)}>
            <TableCell>{item.context}</TableCell>
            <TableCell>{item.defaultLabel}</TableCell>
            <TableCell>
              <Input
                style={{ width: "100%" }}
                readOnly={isReadOnly}
                value={getRecordName(item)}
                onChange={(_, data) => editRecordName(item, data.value)}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
