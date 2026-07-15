import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, Text } from "@fluentui/react-components";
import { useTranslation } from "../../context/TranslationContext";
import type { FormLabelTranslationItemDto } from "../../types/translation";
import { formLabelKey } from "../../types/translationKeys";
import { TranslationDataGrid, type TranslationGridRow } from "./TranslationDataGrid";

interface FormGroup {
  formId: string;
  formName: string;
  formNameLocalized: string;
  items: FormLabelTranslationItemDto[];
}

/** Groups form label items by their owning form, preserving the order in which forms are first seen. */
function groupByForm(items: FormLabelTranslationItemDto[]): FormGroup[] {
  const groups: FormGroup[] = [];
  const byFormId = new Map<string, FormGroup>();
  for (const item of items) {
    let group = byFormId.get(item.formId);
    if (!group) {
      group = { formId: item.formId, formName: item.formName, formNameLocalized: item.formNameLocalized, items: [] };
      byFormId.set(item.formId, group);
      groups.push(group);
    }
    group.items.push(item);
  }
  return groups;
}

/**
 * The form heading: the localized (target-language) name first, then the base (system) name in
 * parentheses. Falls back to just the base name when there is no distinct localized name.
 */
function formHeading(group: FormGroup): string {
  const localized = group.formNameLocalized.trim();
  return localized && localized !== group.formName ? `${localized} (${group.formName})` : group.formName;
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
 * forms). Each form is a collapsible section (all expanded by default) with an editable grid of its
 * labels, so large tables stay manageable.
 */
export function FormLabelGroups({ items, emptyMessage }: { items: FormLabelTranslationItemDto[]; emptyMessage: string }) {
  const { getEditedValue, editFormLabel, isReadOnly } = useTranslation();

  if (items.length === 0) {
    return <div style={{ padding: "16px", color: "var(--colorNeutralForeground3)" }}>{emptyMessage}</div>;
  }

  const groups = groupByForm(items);

  return (
    <Accordion multiple collapsible defaultOpenItems={groups.map((group) => group.formId)}>
      {groups.map((group) => (
        <AccordionItem key={group.formId} value={group.formId}>
          <AccordionHeader>
            <Text weight="semibold">{formHeading(group)}</Text>
          </AccordionHeader>
          <AccordionPanel>
            <TranslationDataGrid<FormLabelTranslationItemDto>
              rows={group.items.map(toFormLabelRow)}
              getEditedValue={getEditedValue}
              onEdit={editFormLabel}
              emptyMessage={emptyMessage}
              readOnly={isReadOnly}
            />
          </AccordionPanel>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
