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

/** The three translatable table-level metadata fields shown in the "Meta Data" tab. */
export type TableMetadataField = "displayName" | "displayCollectionName" | "description";

/**
 * The translatable table-level metadata: display name, plural (collection) name and description, each
 * with its base-language text (read-only) and the selected target-language text (editable).
 */
export interface TableMetadataDto {
  logicalName: string;
  defaultDisplayName: string;
  translatedDisplayName: string;
  defaultCollectionName: string;
  translatedCollectionName: string;
  defaultDescription: string;
  translatedDescription: string;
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
  /** Form tab labels (elementType "Tab"), grouped by form in the UI. */
  tabs: FormLabelTranslationItemDto[];
  sections: FormLabelTranslationItemDto[];
  formColumns: FormLabelTranslationItemDto[];
  optionSetValues: OptionSetValueTranslationItemDto[];
  /** Table-level metadata (display/plural name, description); only set for a table selection. */
  tableMetadata?: TableMetadataDto;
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

/**
 * Changed table-level metadata to be persisted. Each field is set only if it was edited; an undefined
 * field means it was not changed and must be left untouched.
 */
export type TableMetadataSaveItem = Partial<Record<TableMetadataField, string>>;

/** The full set of pending changes for a save-and-publish operation. */
export interface SaveTranslationsRequest {
  lcid: number;
  columns: ColumnTranslationSaveItem[];
  formLabels: FormLabelSaveItem[];
  optionSetValues: OptionSetValueSaveItem[];
  /** Changed table-level metadata, or undefined if none of the metadata fields were edited. */
  tableMetadata?: TableMetadataSaveItem;
}

/** Result of a save-and-publish operation. */
export interface SaveTranslationsResultDto {
  success: boolean;
  publishedAtUtc: string | null;
  errors: string[];
}

/**
 * The translation categories shown as tabs in the UI. `tabs`/`sections`/`formColumns` are the form-based
 * categories (grouped by form in the UI). `forms` (form names) and `views` (view names) are reserved for
 * a follow-up.
 */
export type TranslationCategory =
  | "metadata"
  | "columns"
  | "tabs"
  | "sections"
  | "formColumns"
  | "optionSetValues";
