/** A single translatable column (attribute) display name. */
export interface ColumnTranslationItemDto {
  logicalName: string;
  defaultLabel: string;
  translatedLabel: string;
}

/** A single translatable label found inside a form's FormXml (tab, section or field/cell label override). */
export interface FormLabelTranslationItemDto {
  formId: string;
  formName: string;
  objectId: string;
  logicalName: string;
  defaultLabel: string;
  translatedLabel: string;
}

/** A single translatable option (choice) value, with both its label and description. */
export interface OptionSetValueTranslationItemDto {
  optionSetName: string | null;
  entityLogicalName: string | null;
  attributeLogicalName: string | null;
  optionValue: number;
  defaultLabel: string;
  translatedLabel: string;
  defaultDescription: string;
  translatedDescription: string;
}

/** The display name of a global option set, shown as read-only context above its options. */
export interface OptionSetHeaderDto {
  name: string;
  defaultDisplayName: string;
  translatedDisplayName: string;
}

/** Counters that let the UI explain why a form-based tab has no rows. */
export interface TranslationDiagnostics {
  /** Number of translatable forms (Main/Quick View/Quick Create) found for the table. */
  formsTranslatable: number;
  /** Total number of tab/section/cell labels extracted across all translatable forms. */
  formLabelsExtracted: number;
}

/** The complete set of translatable items for a selected table or global option set. */
export interface TranslationSetDto {
  entityLogicalName: string | null;
  columns: ColumnTranslationItemDto[];
  forms: FormLabelTranslationItemDto[];
  sections: FormLabelTranslationItemDto[];
  formColumns: FormLabelTranslationItemDto[];
  optionSetValues: OptionSetValueTranslationItemDto[];
  /** Display name of the selected global option set (only set for a global option set selection). */
  optionSetHeader?: OptionSetHeaderDto;
  /** Present for table selections; helps diagnose empty form tabs. */
  diagnostics?: TranslationDiagnostics;
}

/** A changed column translation to be persisted. */
export interface ColumnTranslationSaveItem {
  logicalName: string;
  text: string;
}

/** A changed form label (tab, section or field/cell) translation to be persisted. */
export interface FormLabelSaveItem {
  formId: string;
  objectId: string;
  text: string;
}

/**
 * A changed option (choice) value translation to be persisted. At least one of `label`/`description` is
 * set; an undefined field means it was not edited and must be left untouched.
 */
export interface OptionSetValueSaveItem {
  optionSetName: string | null;
  entityLogicalName: string | null;
  attributeLogicalName: string | null;
  optionValue: number;
  label?: string;
  description?: string;
}

/** The full set of pending changes for a save-and-publish operation. */
export interface SaveTranslationsRequest {
  lcid: number;
  columns: ColumnTranslationSaveItem[];
  formLabels: FormLabelSaveItem[];
  optionSetValues: OptionSetValueSaveItem[];
}

/** Result of a save-and-publish operation. */
export interface SaveTranslationsResultDto {
  success: boolean;
  publishedAtUtc: string | null;
  errors: string[];
}

/** The 5 translation categories shown as tabs in the UI. */
export type TranslationCategory = "columns" | "forms" | "sections" | "formColumns" | "optionSetValues";
