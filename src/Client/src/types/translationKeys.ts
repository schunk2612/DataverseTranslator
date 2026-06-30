import type {
  ColumnTranslationItemDto,
  FormLabelTranslationItemDto,
  OptionSetValueTranslationItemDto,
} from "./translation";

/** Builds the dirty-tracking key for a column translation item. */
export function columnKey(item: Pick<ColumnTranslationItemDto, "logicalName">): string {
  return item.logicalName;
}

/** Builds the dirty-tracking key for a form tab/section/cell label item. */
export function formLabelKey(item: Pick<FormLabelTranslationItemDto, "formId" | "objectId">): string {
  return `${item.formId}:${item.objectId}`;
}

/** Builds the dirty-tracking key for an option set value item. */
export function optionSetValueKey(
  item: Pick<
    OptionSetValueTranslationItemDto,
    "optionSetName" | "entityLogicalName" | "attributeLogicalName" | "optionValue"
  >,
): string {
  return `${item.optionSetName ?? ""}:${item.entityLogicalName ?? ""}:${item.attributeLogicalName ?? ""}:${item.optionValue}`;
}
