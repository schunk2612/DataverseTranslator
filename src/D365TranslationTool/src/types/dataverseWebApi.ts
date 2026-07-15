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

/**
 * A single table's metadata as returned by `getEntityMetadata`, narrowed to the translatable
 * table-level labels (display name, plural/collection name, description).
 */
export interface EntityMetadataDetailRow extends DataverseAPI.EntityMetadata {
  DisplayCollectionName?: DataverseAPI.Label | null;
  Description?: DataverseAPI.Label | null;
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
  IsCustomizable?: { Value: boolean };
}

/** A single choice/option within an option set (local or global). */
export interface OptionRow {
  Value: number;
  Label: DataverseAPI.Label | null;
  Description: DataverseAPI.Label | null;
}

/** The `OptionSet` complex property expanded off a local (non-global) picklist/state/status attribute. */
export interface LocalOptionSet {
  IsGlobal?: boolean;
  /** Technical (schema) name of the option set. */
  Name?: string;
  DisplayName?: DataverseAPI.Label | null;
  Options: OptionRow[];
}

/** A global option set retrieved via `GlobalOptionSetDefinitions(Name='...')`. */
export interface GlobalOptionSetDefinition {
  Name: string;
  DisplayName: DataverseAPI.Label | null;
  Options: OptionRow[];
}

/** A `systemform` row as returned by `queryData("systemforms?...")`. */
export interface SystemFormRow {
  formid: string;
  name: string;
  formxml: string;
}

/** A `savedquery` (view) row as returned by `queryData("savedqueries?...")`. */
export interface SavedQueryRow {
  savedqueryid: string;
  name: string;
  /** Numeric view type (0 = public, 4 = quick find, 64 = lookup, ...). */
  querytype: number;
}

/** Response shape of the `RetrieveAvailableLanguages` unbound function. */
export interface RetrieveAvailableLanguagesResult {
  LocaleIds: number[];
}

