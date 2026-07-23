import type { LanguageDto, OptionSetListItemDto, TableListItemDto } from "../types/metadata";
import type {
  ColumnTranslationItemDto,
  OptionSetValueSaveItem,
  OptionSetValueTranslationItemDto,
  SaveTranslationsRequest,
  SaveTranslationsResultDto,
  TableMetadataDto,
  TableMetadataSaveItem,
  TranslationSetDto,
} from "../types/translation";
import type {
  AttributeMetadataRow,
  EntityMetadataDetailRow,
  EntityMetadataRow,
  GlobalOptionSetDefinition,
  GlobalOptionSetRow,
  LocalOptionSet,
  RetrieveAvailableLanguagesResult,
} from "../types/dataverseWebApi";
import { createSingleLanguageLabel, getDefaultText, getText, setLocalizedLabel } from "./labelHelper";
import { describeLanguage } from "./lcidLanguageNames";
import {
  getUserUiLanguage,
  loadImpersonatedTranslations,
  resetUserCache,
  saveFormLabels,
  saveRecordNames,
} from "./formTranslationService";

/** English (1033) is used as a hard fallback when the organization's base language cannot be determined. */
const FALLBACK_BASE_LCID = 1033;

let baseLcidCache: number | null = null;
let uiLcidCache: number | null = null;

/**
 * Clears cached organization- and user-level metadata (base language, user UI language). Must be called
 * whenever the active PPTB connection changes, since the cache is only valid per organization/user.
 */
export function resetMetadataCache(): void {
  baseLcidCache = null;
  uiLcidCache = null;
  resetUserCache();
}

/** Returns the connected user's UI language LCID in Dynamics (cached per connection). */
export async function getUserUiLanguageCode(): Promise<number> {
  if (uiLcidCache !== null) {
    return uiLcidCache;
  }
  uiLcidCache = await getUserUiLanguage();
  return uiLcidCache;
}

/** Returns the organization's base (default) language LCID (cached per connection). */
export async function getBaseLanguageCode(): Promise<number> {
  if (baseLcidCache !== null) {
    return baseLcidCache;
  }
  const result = await window.dataverseAPI.queryData("organizations?$select=languagecode");
  const first = result.value[0] as { languagecode?: number } | undefined;
  baseLcidCache = first?.languagecode ?? FALLBACK_BASE_LCID;
  return baseLcidCache;
}

/** Returns the language packs installed and enabled in the organization. */
export async function getLanguages(): Promise<LanguageDto[]> {
  const [baseLcid, response] = await Promise.all([
    getBaseLanguageCode(),
    window.dataverseAPI.execute({ operationName: "RetrieveAvailableLanguages", operationType: "function" }),
  ]);

  const localeIds = (response as unknown as RetrieveAvailableLanguagesResult).LocaleIds ?? [];

  return localeIds
    .map((lcid) => ({ lcid, displayName: describeLanguage(lcid), isDefault: lcid === baseLcid }))
    .sort((a, b) => a.displayName.localeCompare(b.displayName, "en"));
}

/**
 * Returns the display text of a metadata label preferring the connected user's UI language, falling back
 * to the organization's base language (and finally `fallback`) when that language has no localized label.
 * Metadata labels carry all installed languages at once, so no language switch is needed.
 */
function displayLabel(
  label: DataverseAPI.Label | null | undefined,
  uiLcid: number,
  baseLcid: number,
  fallback: string,
): string {
  return getText(label, uiLcid) || getDefaultText(label, baseLcid) || fallback;
}

/** Returns all tables (with their customizable flag), sorted by display name. */
export async function getTables(): Promise<TableListItemDto[]> {
  const [baseLcid, uiLcid] = await Promise.all([getBaseLanguageCode(), getUserUiLanguageCode()]);
  const result = await window.dataverseAPI.getAllEntitiesMetadata([
    "LogicalName",
    "DisplayName",
    "IsCustomEntity",
    "IsCustomizable",
  ]);

  const rows = result.value as unknown as EntityMetadataRow[];

  return rows
    .map((e) => ({
      logicalName: e.LogicalName,
      displayName: displayLabel(e.DisplayName, uiLcid, baseLcid, e.LogicalName),
      isCustomEntity: e.IsCustomEntity,
      isCustomizable: e.IsCustomizable?.Value ?? false,
    }))
    .sort((a, b) => a.displayName.localeCompare(b.displayName, "en"));
}

/** Returns all global option sets, sorted by display name. */
export async function getGlobalOptionSets(): Promise<OptionSetListItemDto[]> {
  const [baseLcid, uiLcid] = await Promise.all([getBaseLanguageCode(), getUserUiLanguageCode()]);
  const result = await window.dataverseAPI.queryData(
    "GlobalOptionSetDefinitions?$select=Name,DisplayName,IsCustomizable",
  );
  const rows = result.value as unknown as GlobalOptionSetRow[];

  return rows
    .map((o) => ({
      name: o.Name,
      displayName: displayLabel(o.DisplayName, uiLcid, baseLcid, o.Name),
      isCustomizable: o.IsCustomizable?.Value ?? false,
    }))
    .sort((a, b) => a.displayName.localeCompare(b.displayName, "en"));
}

/**
 * Loads all translatable columns, form tab/section/cell labels and local option set values for a table.
 */
export async function getTableTranslations(entityLogicalName: string, targetLcid: number): Promise<TranslationSetDto> {
  // Metadata labels (table, columns, option sets) contain all languages regardless of the caller's UI
  // language, so they load in parallel in the connection's current context.
  const [baseLcid, entityMetadata, attributesResult, localOptionSetsByAttribute] = await Promise.all([
    getBaseLanguageCode(),
    window.dataverseAPI.getEntityMetadata(entityLogicalName, true, [
      "LogicalName",
      "DisplayName",
      "DisplayCollectionName",
      "Description",
    ]) as Promise<EntityMetadataDetailRow>,
    window.dataverseAPI.getEntityRelatedMetadata(entityLogicalName, "Attributes", [
      "LogicalName",
      "AttributeType",
      "AttributeOf",
      "DisplayName",
    ]),
    retrieveAllLocalOptionSets(entityLogicalName),
  ]);

  const tableMetadata: TableMetadataDto = {
    logicalName: entityLogicalName,
    defaultDisplayName: getDefaultText(entityMetadata.DisplayName, baseLcid),
    translatedDisplayName: getText(entityMetadata.DisplayName, targetLcid),
    defaultCollectionName: getDefaultText(entityMetadata.DisplayCollectionName, baseLcid),
    translatedCollectionName: getText(entityMetadata.DisplayCollectionName, targetLcid),
    defaultDescription: getDefaultText(entityMetadata.Description, baseLcid),
    translatedDescription: getText(entityMetadata.Description, targetLcid),
  };

  const attributes = (attributesResult.value as unknown as AttributeMetadataRow[]).filter(
    (a) => !a.AttributeOf && a.DisplayName,
  );

  const columns: ColumnTranslationItemDto[] = attributes.map((a) => ({
    logicalName: a.LogicalName,
    defaultLabel: getDefaultText(a.DisplayName, baseLcid),
    translatedLabel: getText(a.DisplayName, targetLcid),
  }));

  // Fallback source for an option set's display name: the owning column's display name (local option sets
  // often carry no DisplayName of their own).
  const attributeLabelByName = new Map(attributes.map((a) => [a.LogicalName, a.DisplayName]));

  const optionSetValues: OptionSetValueTranslationItemDto[] = [];
  for (const [attributeLogicalName, optionSet] of localOptionSetsByAttribute) {
    if (optionSet.IsGlobal) {
      continue;
    }
    const technicalName = optionSet.Name || attributeLogicalName;
    const attributeLabel = attributeLabelByName.get(attributeLogicalName);
    const displayLabel =
      getText(optionSet.DisplayName, targetLcid) ||
      getText(attributeLabel, targetLcid) ||
      getDefaultText(optionSet.DisplayName, baseLcid) ||
      getDefaultText(attributeLabel, baseLcid) ||
      technicalName;
    for (const option of optionSet.Options) {
      optionSetValues.push({
        optionSetName: null,
        entityLogicalName,
        attributeLogicalName,
        optionValue: option.Value,
        defaultLabel: getDefaultText(option.Label, baseLcid),
        translatedLabel: getText(option.Label, targetLcid),
        defaultDescription: getDefaultText(option.Description, baseLcid),
        translatedDescription: getText(option.Description, targetLcid),
        optionSetDisplayLabel: displayLabel,
        optionSetTechnicalName: technicalName,
      });
    }
  }

  // Form/view names and form labels require language impersonation (see formTranslationService) and
  // therefore run separately, in a single impersonation loop.
  const impersonated = await loadImpersonatedTranslations(entityLogicalName, baseLcid, targetLcid);

  return {
    entityLogicalName,
    tableMetadata,
    columns,
    viewNames: impersonated.viewNames,
    formNames: impersonated.formNames,
    tabs: impersonated.tabs,
    sections: impersonated.sections,
    formColumns: impersonated.formColumns,
    optionSetValues,
    diagnostics: {
      formsTranslatable: impersonated.formsTranslatable,
      formLabelsExtracted: impersonated.formLabelsExtracted,
    },
  };
}

/** Loads the display name and translatable option values (label + description) of a global option set. */
export async function getGlobalOptionSetTranslations(
  optionSetName: string,
  targetLcid: number,
): Promise<TranslationSetDto> {
  const baseLcid = await getBaseLanguageCode();
  const result = await window.dataverseAPI.queryData(`GlobalOptionSetDefinitions(Name='${optionSetName}')`);
  const optionSet = result as unknown as GlobalOptionSetDefinition;

  const displayLabel =
    getText(optionSet.DisplayName, targetLcid) || getDefaultText(optionSet.DisplayName, baseLcid) || optionSetName;

  const optionSetValues: OptionSetValueTranslationItemDto[] = (optionSet.Options ?? []).map((option) => ({
    optionSetName,
    entityLogicalName: null,
    attributeLogicalName: null,
    optionValue: option.Value,
    defaultLabel: getDefaultText(option.Label, baseLcid),
    translatedLabel: getText(option.Label, targetLcid),
    defaultDescription: getDefaultText(option.Description, baseLcid),
    translatedDescription: getText(option.Description, targetLcid),
    optionSetDisplayLabel: displayLabel,
    optionSetTechnicalName: optionSetName,
  }));

  return {
    entityLogicalName: null,
    columns: [],
    viewNames: [],
    formNames: [],
    tabs: [],
    sections: [],
    formColumns: [],
    optionSetValues,
    optionSetHeader: {
      name: optionSetName,
      defaultDisplayName: getDefaultText(optionSet.DisplayName, baseLcid),
      translatedDisplayName: getText(optionSet.DisplayName, targetLcid),
    },
  };
}

/** Persists the changed columns, form labels and local option set values for a table and publishes it. */
export async function saveTableTranslations(
  entityLogicalName: string,
  request: SaveTranslationsRequest,
): Promise<SaveTranslationsResultDto> {
  const errors: string[] = [];

  if (request.tableMetadata && Object.keys(request.tableMetadata).length > 0) {
    try {
      await saveTableMetadata(entityLogicalName, request.tableMetadata, request.lcid);
    } catch (error) {
      errors.push(error instanceof Error ? error.message : String(error));
    }
  }

  await runCollectingErrors(errors, request.columns, async (item) => {
    // updateAttribute uses PUT semantics and requires the full attribute definition.
    const current = await window.dataverseAPI.getEntityRelatedMetadata(
      entityLogicalName,
      `Attributes(LogicalName='${item.logicalName}')` as DataverseAPI.EntityRelatedMetadataPath,
    );
    const attributeDefinition = current as Record<string, unknown>;
    // Merge the edit into the existing labels so only the selected language changes; replacing the whole
    // DisplayName with a single language would drop the other languages, including the base language.
    attributeDefinition.DisplayName = setLocalizedLabel(
      attributeDefinition.DisplayName as DataverseAPI.Label | undefined,
      request.lcid,
      item.text,
    );
    await window.dataverseAPI.updateAttribute(entityLogicalName, item.logicalName, attributeDefinition, {
      mergeLabels: true,
    });
  });

  await runCollectingErrors(errors, request.optionSetValues, (item) => updateOptionValue(item, request.lcid));

  // Form labels and form/view names are written via language impersonation (see formTranslationService).
  const baseLcid = await getBaseLanguageCode();
  await saveFormLabels(request.formLabels, request.lcid, baseLcid, (message) => errors.push(message));
  await saveRecordNames(request.recordNames, request.lcid, (message) => errors.push(message));

  if (errors.length === 0) {
    await window.dataverseAPI.publishCustomizations(entityLogicalName);

    const globalOptionSetNames = [...new Set(request.optionSetValues.map((v) => v.optionSetName).filter(Boolean))];
    if (globalOptionSetNames.length > 0) {
      await publishOptionSets(globalOptionSetNames as string[]);
    }
  }

  return { success: errors.length === 0, publishedAtUtc: errors.length === 0 ? new Date().toISOString() : null, errors };
}

/**
 * Persists the changed values of a single global option set and, if provided, its display name
 * translation, then publishes it.
 */
export async function saveGlobalOptionSetTranslations(
  optionSetName: string,
  lcid: number,
  items: OptionSetValueSaveItem[],
  displayNameText?: string,
): Promise<SaveTranslationsResultDto> {
  const errors: string[] = [];

  await runCollectingErrors(errors, items, (item) => updateOptionValue({ ...item, optionSetName }, lcid));

  if (displayNameText !== undefined) {
    try {
      await updateGlobalOptionSetDisplayName(optionSetName, displayNameText, lcid);
    } catch (error) {
      errors.push(error instanceof Error ? error.message : String(error));
    }
  }

  if (errors.length === 0) {
    await publishOptionSets([optionSetName]);
  }

  return { success: errors.length === 0, publishedAtUtc: errors.length === 0 ? new Date().toISOString() : null, errors };
}

/** Maps the editable table-metadata fields to their Dataverse entity metadata property names. */
const TABLE_METADATA_PROPERTY: Record<keyof TableMetadataSaveItem, string> = {
  displayName: "DisplayName",
  displayCollectionName: "DisplayCollectionName",
  description: "Description",
};

/**
 * Updates the target-language table-level labels (display name, plural name, description) using the
 * retrieve-modify-PUT pattern that `UpdateEntity` requires. Only edited fields are written and only for the
 * selected language; every other language's label is preserved (see {@link setLocalizedLabel}).
 */
async function saveTableMetadata(
  entityLogicalName: string,
  changes: TableMetadataSaveItem,
  lcid: number,
): Promise<void> {
  const definition = (await window.dataverseAPI.getEntityMetadata(
    entityLogicalName,
    true,
  )) as unknown as Record<string, unknown>;

  for (const [field, property] of Object.entries(TABLE_METADATA_PROPERTY)) {
    const text = changes[field as keyof TableMetadataSaveItem];
    if (text !== undefined) {
      definition[property] = setLocalizedLabel(definition[property] as DataverseAPI.Label | undefined, lcid, text);
    }
  }

  await window.dataverseAPI.updateEntityDefinition(entityLogicalName, definition, { mergeLabels: true });
}

/**
 * Updates the target-language display name of a global option set using the retrieve-modify-PUT pattern
 * required by `UpdateOptionSet`. Only the selected language changes; every other language's display name
 * is preserved (see {@link setLocalizedLabel}).
 */
async function updateGlobalOptionSetDisplayName(optionSetName: string, text: string, lcid: number): Promise<void> {
  const definition = (await window.dataverseAPI.queryData(
    `GlobalOptionSetDefinitions(Name='${optionSetName}')`,
  )) as unknown as Record<string, unknown>;

  delete definition["@odata.context"];
  delete definition["@odata.etag"];
  definition.DisplayName = setLocalizedLabel(definition.DisplayName as DataverseAPI.Label | undefined, lcid, text);

  await window.dataverseAPI.updateGlobalOptionSet(optionSetName, definition, { mergeLabels: true });
}

/**
 * Calls `updateOptionValue` with the PascalCase parameter shape the Dataverse Web API action expects.
 * Only the edited fields (label and/or description) are sent; `MergeLabels` keeps the other languages.
 */
function updateOptionValue(item: OptionSetValueSaveItem, lcid: number): Promise<Record<string, unknown>> {
  const params: Record<string, unknown> = {
    OptionSetName: item.optionSetName ?? undefined,
    EntityLogicalName: item.entityLogicalName ?? undefined,
    AttributeLogicalName: item.attributeLogicalName ?? undefined,
    Value: item.optionValue,
    MergeLabels: true,
  };
  if (item.label !== undefined) {
    params.Label = createSingleLanguageLabel(item.label, lcid);
  }
  if (item.description !== undefined) {
    params.Description = createSingleLanguageLabel(item.description, lcid);
  }
  return window.dataverseAPI.updateOptionValue(params);
}

/** Publishes one or more global option sets via the `PublishXml` unbound action. */
async function publishOptionSets(optionSetNames: string[]): Promise<void> {
  const optionSetsXml = optionSetNames.map((n) => `<optionset>${n}</optionset>`).join("");
  await window.dataverseAPI.execute({
    operationName: "PublishXml",
    operationType: "action",
    parameters: { ParameterXml: `<importexportxml><optionsets>${optionSetsXml}</optionsets></importexportxml>` },
  });
}

/**
 * The `Microsoft.Dynamics.CRM.*AttributeMetadata` casts whose attributes carry an option set. One
 * bulk query per cast retrieves every matching attribute of the table including its expanded
 * `OptionSet` — far fewer roundtrips than querying each attribute individually.
 */
const OPTION_SET_METADATA_CASTS = [
  "PicklistAttributeMetadata",
  "MultiSelectPicklistAttributeMetadata",
  "StateAttributeMetadata",
  "StatusAttributeMetadata",
] as const;

/**
 * Retrieves the option sets of ALL picklist/multi-select/state/status attributes of a table in four
 * bulk queries (one per attribute type cast), keyed by attribute logical name. Casts that fail (e.g.
 * because the table has no attribute of that type) are skipped silently.
 */
async function retrieveAllLocalOptionSets(entityLogicalName: string): Promise<Map<string, LocalOptionSet>> {
  const results = await Promise.all(
    OPTION_SET_METADATA_CASTS.map((cast) =>
      window.dataverseAPI
        .queryData(
          `EntityDefinitions(LogicalName='${entityLogicalName}')/Attributes/Microsoft.Dynamics.CRM.${cast}?$select=LogicalName&$expand=OptionSet`,
        )
        .catch(() => ({ value: [] as Record<string, unknown>[] })),
    ),
  );

  const optionSetsByAttribute = new Map<string, LocalOptionSet>();
  for (const result of results) {
    for (const row of result.value as unknown as Array<{ LogicalName: string; OptionSet: LocalOptionSet | null }>) {
      if (row.OptionSet?.Options) {
        optionSetsByAttribute.set(row.LogicalName, row.OptionSet);
      }
    }
  }
  return optionSetsByAttribute;
}

/** Runs `action` for every item in `items`, collecting a message in `errors` for each failure without stopping. */
async function runCollectingErrors<T>(errors: string[], items: T[], action: (item: T) => Promise<unknown>): Promise<void> {
  const results = await Promise.allSettled(items.map(action));
  for (const result of results) {
    if (result.status === "rejected") {
      errors.push(result.reason instanceof Error ? result.reason.message : String(result.reason));
    }
  }
}
