import { Text } from "@fluentui/react-components";
import { useTranslation } from "../../context/TranslationContext";
import type { FormLabelTranslationItemDto } from "../../types/translation";
import { formLabelKey } from "../../types/translationKeys";
import { TranslationDataGrid, type TranslationGridRow } from "./TranslationDataGrid";

interface FormGroup {
  formId: string;
  formName: string;
  items: FormLabelTranslationItemDto[];
}

/** Groups form label items by their owning form, preserving the order in which forms are first seen. */
function groupByForm(items: FormLabelTranslationItemDto[]): FormGroup[] {
  const groups: FormGroup[] = [];
  const byFormId = new Map<string, FormGroup>();
  for (const item of items) {
    let group = byFormId.get(item.formId);
    if (!group) {
      group = { formId: item.formId, formName: item.formName, items: [] };
      byFormId.set(item.formId, group);
      groups.push(group);
    }
    group.items.push(item);
  }
  return groups;
}

function toFormLabelRow(item: FormLabelTranslationItemDto): TranslationGridRow<FormLabelTranslationItemDto> {
  return {
    key: formLabelKey(item),
    logicalName: item.logicalName,
    defaultLabel: item.defaultLabel,
    translatedLabel: item.translatedLabel,
    original: item,
  };
}

/**
 * Renders form tab/section/field labels grouped by the form they belong to (a table can have several
 * forms). Each form gets a heading followed by an editable grid of that form's labels.
 */
export function FormLabelGroups({ items, emptyMessage }: { items: FormLabelTranslationItemDto[]; emptyMessage: string }) {
  const { getEditedValue, editFormLabel, isReadOnly } = useTranslation();

  if (items.length === 0) {
    return <div style={{ padding: "16px", color: "var(--colorNeutralForeground3)" }}>{emptyMessage}</div>;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px", padding: "8px 0" }}>
      {groupByForm(items).map((group) => (
        <section key={group.formId}>
          <div style={{ padding: "4px 12px 8px" }}>
            <Text weight="semibold">{group.formName}</Text>
          </div>
          <TranslationDataGrid<FormLabelTranslationItemDto>
            rows={group.items.map(toFormLabelRow)}
            getEditedValue={getEditedValue}
            onEdit={editFormLabel}
            emptyMessage={emptyMessage}
            readOnly={isReadOnly}
          />
        </section>
      ))}
    </div>
  );
}
