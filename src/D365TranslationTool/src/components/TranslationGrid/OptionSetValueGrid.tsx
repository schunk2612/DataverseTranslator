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
import type { OptionSetValueTranslationItemDto } from "../../types/translation";
import { optionSetValueKey } from "../../types/translationKeys";
import { CopyFromBaseButton, StatusDot, useGridStyles, type RowStatus } from "./rowStatus";

/**
 * Editable grid for choice (option set) values. Each option shows a status dot, its integer value plus the
 * label and description in the base language (read-only) and the selected target language (editable).
 */
export function OptionSetValueGrid({ items }: { items: OptionSetValueTranslationItemDto[] }) {
  const styles = useGridStyles();
  const {
    isReadOnly,
    editOptionSetValueLabel,
    editOptionSetValueDescription,
    getOptionSetValueLabel,
    getOptionSetValueDescription,
  } = useTranslation();

  if (items.length === 0) {
    return <div style={{ padding: "16px", color: "var(--colorNeutralForeground3)" }}>No choice values found.</div>;
  }

  return (
    <Table size="small" aria-label="Choice values">
      <TableHeader>
        <TableRow>
          <TableHeaderCell className={`${styles.headerCell} ${styles.statusCell}`} />
          <TableHeaderCell className={styles.headerCell} style={{ width: "80px" }}>
            Value
          </TableHeaderCell>
          <TableHeaderCell className={styles.headerCell}>Label (default language)</TableHeaderCell>
          <TableHeaderCell className={styles.headerCell}>Label (selected language)</TableHeaderCell>
          <TableHeaderCell className={styles.headerCell}>Description (default language)</TableHeaderCell>
          <TableHeaderCell className={styles.headerCell}>Description (selected language)</TableHeaderCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => {
          const labelValue = getOptionSetValueLabel(item);
          const descriptionValue = getOptionSetValueDescription(item);
          const changed = labelValue !== item.translatedLabel || descriptionValue !== item.translatedDescription;
          const status: RowStatus = changed ? "changed" : labelValue.trim() !== "" ? "translated" : "open";
          const canCopyLabel = !isReadOnly && item.defaultLabel !== "" && labelValue !== item.defaultLabel;
          const canCopyDescription =
            !isReadOnly && item.defaultDescription !== "" && descriptionValue !== item.defaultDescription;
          return (
            <TableRow key={optionSetValueKey(item)} className={changed ? styles.changedRow : undefined}>
              <TableCell className={styles.statusCell}>
                <StatusDot status={status} />
              </TableCell>
              <TableCell>{item.optionValue}</TableCell>
              <TableCell>{item.defaultLabel}</TableCell>
              <TableCell>
                <div className={styles.valueCell}>
                  <Input
                    className={styles.valueInput}
                    readOnly={isReadOnly}
                    value={labelValue}
                    onChange={(_, data) => editOptionSetValueLabel(item, data.value)}
                  />
                  {canCopyLabel && <CopyFromBaseButton onCopy={() => editOptionSetValueLabel(item, item.defaultLabel)} />}
                </div>
              </TableCell>
              <TableCell>{item.defaultDescription}</TableCell>
              <TableCell>
                <div className={styles.valueCell}>
                  <Input
                    className={styles.valueInput}
                    readOnly={isReadOnly}
                    value={descriptionValue}
                    onChange={(_, data) => editOptionSetValueDescription(item, data.value)}
                  />
                  {canCopyDescription && (
                    <CopyFromBaseButton onCopy={() => editOptionSetValueDescription(item, item.defaultDescription)} />
                  )}
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
