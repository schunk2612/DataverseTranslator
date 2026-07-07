import type { LanguageDto, OptionSetListItemDto, TableListItemDto } from "../types/metadata";
import type {
  ColumnTranslationItemDto,
  FormLabelTranslationItemDto,
  OptionSetValueSaveItem,
  OptionSetValueTranslationItemDto,
  SaveTranslationsRequest,
  SaveTranslationsResultDto,
  TranslationSetDto,
} from "../types/translation";
import type {
  AttributeMetadataRow,
  EntityMetadataRow,
  GlobalOptionSetRow,
  LocalOptionSet,
  RetrieveAvailableLanguagesResult,
  SystemFormRow,
} from "../types/dataverseWebApi";
import { OPTION_SET_ATTRIBUTE_TYPES } from "../types/dataverseWebApi";
import { createSingleLanguageLabel, getDefaultText, getText } from "./labelHelper";
import { describeLanguage } from "./lcidLanguageNames";
import { applyLabel, extractLabels } from "./formXmlLabelService";

/** English (1033) is used as a hard fallback when the organization's base language cannot be determined. */
const FALLBACK_BASE_LCID = 1033;

/** Returns the organization's base (default) language LCID. */
export async function getBaseLanguageCode(): Promise<number> {
  const result = await window.dataverseAPI.queryData("organizations?$select=languagecode");
  const first = result.value[0] as { languagecode?: number } | undefined;
  return first?.languagecode ?? FALLBACK_BASE_LCID;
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
    .sort((a, b) => a.displayName.localeCompare(b.displayName, "de"));
}

/** Returns all customizable tables, sorted by display name. */
export async function getTables(): Promise<TableListItemDto[]> {
  const baseLcid = await getBaseLanguageCode();
  const result = await window.dataverseAPI.getAllEntitiesMetadata([
    "LogicalName",
    "DisplayName",
    "IsCustomEntity",
    "IsCustomizable",
  ]);

  const rows = result.value as unknown as EntityMetadataRow[];

  return rows
    .filter((e) => e.IsCustomizable?.Value === true)
    .map((e) => ({
      logicalName: e.LogicalName,
      displayName: getDefaultText(e.DisplayName, baseLcid) || e.LogicalName,
      isCustomEntity: e.IsCustomEntity,
    }))
    .sort((a, b) => a.displayName.localeCompare(b.displayName, "de"));
}

/** Returns all global option sets, sorted by display name. */
export async function getGlobalOptionSets(): Promise<OptionSetListItemDto[]> {
  const baseLcid = await getBaseLanguageCode();
  const result = await window.dataverseAPI.queryData("GlobalOptionSetDefinitions?$select=Name,DisplayName");
  const rows = result.value as unknown as GlobalOptionSetRow[];

  return rows
    .map((o) => ({ name: o.Name, displayName: getDefaultText(o.DisplayName, baseLcid) || o.Name }))
    .sort((a, b) => a.displayName.localeCompare(b.displayName, "de"));
}

/**
 * Loads all translatable columns, form tab/section/cell labels and local option set values for a table.
 */
export async function getTableTranslations(entityLogicalName: string, targetLcid: number): Promise<TranslationSetDto> {
  const baseLcid = await getBaseLanguageCode();

  const [attributesResult, forms] = await Promise.all([
    window.dataverseAPI.getEntityRelatedMetadata(entityLogicalName, "Attributes", [
      "LogicalName",
      "AttributeType",
      "AttributeOf",
      "DisplayName",
    ]),
    retrieveForms(entityLogicalName),
  ]);

  const attributes = (attributesResult.value as unknown as AttributeMetadataRow[]).filter(
    (a) => !a.AttributeOf && a.DisplayName,
  );

  const columns: ColumnTranslationItemDto[] = attributes.map((a) => ({
    logicalName: a.LogicalName,
    defaultLabel: getDefaultText(a.DisplayName, baseLcid),
    translatedLabel: getText(a.DisplayName, targetLcid),
  }));

  const localOptionSetAttributes = attributes.filter((a) => OPTION_SET_ATTRIBUTE_TYPES.has(a.AttributeType));
  const localOptionSets = await Promise.all(
    localOptionSetAttributes.map((a) => retrieveLocalOptionSet(entityLogicalName, a.LogicalName)),
  );

  const optionSetValues: OptionSetValueTranslationItemDto[] = [];
  localOptionSetAttributes.forEach((attribute, index) => {
    const optionSet = localOptionSets[index];
    if (!optionSet || optionSet.IsGlobal) {
      return;
    }
    for (const option of optionSet.Options) {
      optionSetValues.push({
        optionSetName: null,
        entityLogicalName,
        attributeLogicalName: attribute.LogicalName,
        optionValue: option.Value,
        defaultLabel: getDefaultText(option.Label, baseLcid),
        translatedLabel: getText(option.Label, targetLcid),
      });
    }
  });

  const dto: TranslationSetDto = {
    entityLogicalName,
    columns,
    forms: [],
    sections: [],
    formColumns: [],
    optionSetValues,
  };

  for (const form of forms) {
    for (const label of extractLabels(form.formxml)) {
      const item: FormLabelTranslationItemDto = {
        formId: form.formid,
        formName: form.name,
        objectId: label.objectId,
        logicalName: label.name,
        defaultLabel: label.labelsByLcid.get(baseLcid) ?? "",
        translatedLabel: label.labelsByLcid.get(targetLcid) ?? "",
      };

      if (label.elementType === "Tab") {
        dto.forms.push(item);
      } else if (label.elementType === "Section") {
        dto.sections.push(item);
      } else {
        dto.formColumns.push(item);
      }
    }
  }

  return dto;
}

/** Loads the translatable option values of a single global option set. */
export async function getGlobalOptionSetTranslations(
  optionSetName: string,
  targetLcid: number,
): Promise<TranslationSetDto> {
  const baseLcid = await getBaseLanguageCode();
  const result = await window.dataverseAPI.queryData(`GlobalOptionSetDefinitions(Name='${optionSetName}')`);
  const optionSet = result as unknown as LocalOptionSet;

  const optionSetValues: OptionSetValueTranslationItemDto[] = (optionSet.Options ?? []).map((option) => ({
    optionSetName,
    entityLogicalName: null,
    attributeLogicalName: null,
    optionValue: option.Value,
    defaultLabel: getDefaultText(option.Label, baseLcid),
    translatedLabel: getText(option.Label, targetLcid),
  }));

  return { entityLogicalName: null, columns: [], forms: [], sections: [], formColumns: [], optionSetValues };
}

/** Persists the changed columns, form labels and local option set values for a table and publishes it. */
export async function saveTableTranslations(
  entityLogicalName: string,
  request: SaveTranslationsRequest,
): Promise<SaveTranslationsResultDto> {
  const errors: string[] = [];

  await runCollectingErrors(errors, request.columns, async (item) => {
    // updateAttribute uses PUT semantics and requires the full attribute definition.
    const current = await window.dataverseAPI.getEntityRelatedMetadata(
      entityLogicalName,
      `Attributes(LogicalName='${item.logicalName}')` as DataverseAPI.EntityRelatedMetadataPath,
    );
    const attributeDefinition = current as Record<string, unknown>;
    attributeDefinition.DisplayName = createSingleLanguageLabel(item.text, request.lcid);
    await window.dataverseAPI.updateAttribute(entityLogicalName, item.logicalName, attributeDefinition, {
      mergeLabels: true,
    });
  });

  await runCollectingErrors(errors, request.optionSetValues, (item) => updateOptionValue(item, request.lcid));

  const formGroups = groupFormLabelsByForm(request.formLabels);
  await runCollectingErrors(errors, Array.from(formGroups.entries()), async ([formId, changes]) => {
    const form = await window.dataverseAPI.retrieve("systemform", formId, ["formxml"]);
    let formXml = (form as Pick<SystemFormRow, "formxml">).formxml;
    for (const change of changes) {
      formXml = applyLabel(formXml, change.objectId, request.lcid, change.text);
    }
    await window.dataverseAPI.update("systemform", formId, { formxml: formXml });
  });

  if (errors.length === 0) {
    await window.dataverseAPI.publishCustomizations(entityLogicalName);

    const globalOptionSetNames = [...new Set(request.optionSetValues.map((v) => v.optionSetName).filter(Boolean))];
    if (globalOptionSetNames.length > 0) {
      await publishOptionSets(globalOptionSetNames as string[]);
    }
  }

  return { success: errors.length === 0, publishedAtUtc: errors.length === 0 ? new Date().toISOString() : null, errors };
}

/** Persists the changed values of a single global option set and publishes it. */
export async function saveGlobalOptionSetTranslations(
  optionSetName: string,
  lcid: number,
  items: OptionSetValueSaveItem[],
): Promise<SaveTranslationsResultDto> {
  const errors: string[] = [];

  await runCollectingErrors(errors, items, (item) => updateOptionValue({ ...item, optionSetName }, lcid));

  if (errors.length === 0) {
    await publishOptionSets([optionSetName]);
  }

  return { success: errors.length === 0, publishedAtUtc: errors.length === 0 ? new Date().toISOString() : null, errors };
}

/** Calls `updateOptionValue` with the PascalCase parameter shape the Dataverse Web API action expects. */
function updateOptionValue(item: OptionSetValueSaveItem, lcid: number): Promise<Record<string, unknown>> {
  return window.dataverseAPI.updateOptionValue({
    OptionSetName: item.optionSetName ?? undefined,
    EntityLogicalName: item.entityLogicalName ?? undefined,
    AttributeLogicalName: item.attributeLogicalName ?? undefined,
    Value: item.optionValue,
    Label: createSingleLanguageLabel(item.text, lcid),
    MergeLabels: true,
  });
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
 * Retrieves the local (non-global) option set of a single picklist/state/status attribute via
 * `Attributes(LogicalName='...')/OptionSet`. Returns `null` if the attribute has no option set or the
 * request fails (e.g. because the attribute type does not support this expansion).
 */
async function retrieveLocalOptionSet(
  entityLogicalName: string,
  attributeLogicalName: string,
): Promise<LocalOptionSet | null> {
  try {
    const result = await window.dataverseAPI.getEntityRelatedMetadata(
      entityLogicalName,
      `Attributes(LogicalName='${attributeLogicalName}')/OptionSet` as DataverseAPI.EntityRelatedMetadataPath,
    );
    return result as unknown as LocalOptionSet;
  } catch {
    return null;
  }
}

async function retrieveForms(entityLogicalName: string): Promise<SystemFormRow[]> {
  const result = await window.dataverseAPI.queryData(
    `systemforms?$filter=objecttypecode eq '${entityLogicalName}'&$select=formid,name,formxml`,
  );
  return result.value as unknown as SystemFormRow[];
}

function groupFormLabelsByForm(
  formLabels: SaveTranslationsRequest["formLabels"],
): Map<string, SaveTranslationsRequest["formLabels"]> {
  const groups = new Map<string, SaveTranslationsRequest["formLabels"]>();
  for (const change of formLabels) {
    const existing = groups.get(change.formId);
    if (existing) {
      existing.push(change);
    } else {
      groups.set(change.formId, [change]);
    }
  }
  return groups;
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
