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

/**
 * Editable grid for choice (option set) values. Each option shows its integer value plus the label and
 * description in the base language (read-only) and the selected target language (editable).
 */
export function OptionSetValueGrid({ items }: { items: OptionSetValueTranslationItemDto[] }) {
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
          <TableHeaderCell style={{ width: "80px" }}>Value</TableHeaderCell>
          <TableHeaderCell>Label (default language)</TableHeaderCell>
          <TableHeaderCell>Label (selected language)</TableHeaderCell>
          <TableHeaderCell>Description (default language)</TableHeaderCell>
          <TableHeaderCell>Description (selected language)</TableHeaderCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <TableRow key={optionSetValueKey(item)}>
            <TableCell>{item.optionValue}</TableCell>
            <TableCell>{item.defaultLabel}</TableCell>
            <TableCell>
              <Input
                style={{ width: "100%" }}
                readOnly={isReadOnly}
                value={getOptionSetValueLabel(item)}
                onChange={(_, data) => editOptionSetValueLabel(item, data.value)}
              />
            </TableCell>
            <TableCell>{item.defaultDescription}</TableCell>
            <TableCell>
              <Input
                style={{ width: "100%" }}
                readOnly={isReadOnly}
                value={getOptionSetValueDescription(item)}
                onChange={(_, data) => editOptionSetValueDescription(item, data.value)}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
