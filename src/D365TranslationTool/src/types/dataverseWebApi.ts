/**
 * Local, narrowly-typed views of Dataverse Web API metadata shapes that `@pptb/types` only exposes as
 * `Record<string, unknown>` (its `DataverseAPI.EntityMetadata` only declares `LogicalName`/`DisplayName`/
 * `MetadataId` and falls back to an index signature for everything else). These interfaces are used to
 * safely cast the raw results returned by `window.dataverseAPI` calls.
 */

/** A table row as returned by `getAllEntitiesMetadata`, narrowed to the fields this tool needs. */
export interface EntityMetadataRow extends DataverseAPI.EntityMetadata {
  IsCustomEntity: boolean;
  IsCustomizable?: { Value: boolean };
}

/** An attribute row as returned by `getEntityRelatedMetadata(entity, "Attributes", [...])`. */
export interface AttributeMetadataRow {
  LogicalName: string;
  AttributeType: string;
  AttributeOf: string | null;
  DisplayName: DataverseAPI.Label | null;
}

/** A global option set row as returned by `queryData("GlobalOptionSetDefinitions?...")`. */
export interface GlobalOptionSetRow {
  Name: string;
  DisplayName: DataverseAPI.Label | null;
}

/** A single choice/option within an option set (local or global). */
export interface OptionRow {
  Value: number;
  Label: DataverseAPI.Label | null;
}

/** The `OptionSet` complex property expanded off a local (non-global) picklist/state/status attribute. */
export interface LocalOptionSet {
  IsGlobal?: boolean;
  Options: OptionRow[];
}

/** A `systemform` row as returned by `queryData("systemforms?...")`. */
export interface SystemFormRow {
  formid: string;
  name: string;
  formxml: string;
}

/** Response shape of the `RetrieveAvailableLanguages` unbound function. */
export interface RetrieveAvailableLanguagesResult {
  LocaleIds: number[];
}

/**
 * Attribute types that carry an option set (choice) and are therefore locally translatable. Uses the
 * raw string values Dataverse returns for `AttributeType` (matching `DataverseAPI.AttributeMetadataType`)
 * rather than referencing that ambient enum by value, since `@pptb/types` only ships type declarations
 * with no corresponding runtime module to back an enum value lookup.
 */
export const OPTION_SET_ATTRIBUTE_TYPES = new Set<string>(["Picklist", "State", "Status", "MultiSelectPicklist"]);
