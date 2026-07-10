/** A language pack installed and enabled in the connected Dataverse organization. */
export interface LanguageDto {
  lcid: number;
  displayName: string;
  isDefault: boolean;
}

/** A table (entity) available for translation. */
export interface TableListItemDto {
  logicalName: string;
  displayName: string;
  isCustomEntity: boolean;
  /** Whether the table may be customized (managed, non-customizable tables cannot be edited). */
  isCustomizable: boolean;
}

/** A global option set (choice) available for translation. */
export interface OptionSetListItemDto {
  name: string;
  displayName: string;
  /** Whether the option set may be customized (managed, non-customizable option sets cannot be edited). */
  isCustomizable: boolean;
}
