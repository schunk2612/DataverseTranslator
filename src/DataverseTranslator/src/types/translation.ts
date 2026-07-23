/** A single translatable column (attribute) display name. */
export interface ColumnTranslationItemDto {
  logicalName: string;
  defaultLabel: string;
  translatedLabel: string;
}

/** A single translatable label found inside a form's FormXml (tab, section or field/cell label override). */
export interface FormLabelTranslationItemDto {
  formId: string;
  /** The owning form's name in the base (system) language. */
  formName: string;
  /** The owning form's name in the selected target language (empty if not translated). */
  formNameLocalized: string;
  objectId: string;
  logicalName: string;
  defaultLabel: string;
  translatedLabel: string;
}

/**
 * A translatable record name (a form or a view), identified by its record id. The `name` field of
 * `systemform`/`savedquery` is localized per user language, so these are read/written via language
 * impersonation (see formTranslationService), not the metadata label API.
 */
export interface NameTranslationItemDto {
  /** The Dataverse logical entity name to update the record's name in (e.g. "systemform", "savedquery"). */
  entitySet: string;
  recordId: string;
  /** Context shown in the first grid column (the form or view type). */
  context: string;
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
  /** The owning option set's display name in the selected language, used to group/head the local sets. */
  optionSetDisplayLabel: string;
  /** The owning option set's technical (schema) database name. */
  optionSetTechnicalName: string;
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
  /** View names (savedquery.name). */
  viewNames: NameTranslationItemDto[];
  /** Form names (systemform.name). */
  formNames: NameTranslationItemDto[];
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

/** A changed record name (form or view) translation to be persisted via language impersonation. */
export interface NameTranslationSaveItem {
  entitySet: string;
  recordId: string;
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
  /** Changed form/view names, written via language impersonation. */
  recordNames: NameTranslationSaveItem[];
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
 * The translation categories shown as tabs in the UI. `views`/`forms` translate the view/form *names*;
 * `tabs`/`sections`/`formColumns` are the form-based label categories (grouped by form in the UI).
 */
export type TranslationCategory =
  | "metadata"
  | "columns"
  | "optionSetValues"
  | "views"
  | "forms"
  | "tabs"
  | "sections"
  | "formColumns";
