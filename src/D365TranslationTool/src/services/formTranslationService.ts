import type { SavedQueryRow, SystemFormRow } from "../types/dataverseWebApi";
import type {
  FormLabelSaveItem,
  FormLabelTranslationItemDto,
  NameTranslationItemDto,
  NameTranslationSaveItem,
} from "../types/translation";
import { applyLabel, extractLabels } from "./formXmlLabelService";

/**
 * Reads and writes form/view translations that are NOT exposed with all languages at once.
 *
 * - **Form/view labels** (tab/section/field labels): `systemform.formxml` only ever returns labels resolved
 *   to the calling user's UI language, and `RetrieveLocLabels` excludes form elements.
 * - **Form/view names** (`systemform.name`, `savedquery.name`): these are localized per user language too.
 *
 * The established technique (XrmToolBox's Easy Translator) is to temporarily switch the connected user's
 * language, re-read under each language, and merge. Writing works the same way. This module encapsulates
 * that language-impersonation dance; all of the above is read in a single impersonation loop.
 */

/** Delay after switching the user language before the change is reflected in retrieval. */
const LANGUAGE_SWITCH_DELAY_MS = 2000;

/**
 * The `usersettings` entity's actual entity set name. PPTB's CRUD helpers naively pluralize the logical
 * name to the invalid "usersettingses", so we must pass the real set name directly to read/update it.
 */
const USER_SETTINGS_ENTITY_SET = "usersettingscollection";

/** Dataverse form types containing user-facing translatable labels: Main (2), Quick View (6), Quick Create (7). */
const TRANSLATABLE_FORM_TYPES = new Set([2, 6, 7]);

/**
 * Update targets for form/view names. PPTB's `update` pluralizes the given LOGICAL name to the entity set
 * name, so pass the singular logical name: `systemform` → `systemforms`, `savedquery` → `savedqueries`.
 * (Passing the already-plural set name double-pluralizes it, e.g. `savedqueries` → `savedquerieses`.)
 */
const FORM_UPDATE_ENTITY = "systemform";
const VIEW_UPDATE_ENTITY = "savedquery";

/** Human-readable labels for the form types, shown as the first grid column. */
const FORM_TYPE_LABELS: Record<number, string> = { 2: "Main", 6: "Quick View", 7: "Quick Create" };

/** Human-readable labels for the common `savedquery.querytype` values, shown as the first grid column. */
const VIEW_TYPE_LABELS: Record<number, string> = {
  0: "Public",
  1: "Advanced Find",
  2: "Associated",
  4: "Quick Find",
  8: "Sub-grid",
  16: "Outlook Filters",
  64: "Lookup",
};

/** The connected user's language preferences, captured so they can be restored afterwards. */
interface UserLanguageSettings {
  userId: string;
  uiLanguageId: number;
  localeId: number;
  helpLanguageId: number;
}

let cachedUserId: string | null = null;

/** Clears the cached current-user id. Must be called when the active connection changes. */
export function resetUserCache(): void {
  cachedUserId = null;
}

/** Returns the connected user's configured UI language LCID in Dynamics (e.g. 1033 for English). */
export async function getUserUiLanguage(): Promise<number> {
  const settings = await getUserLanguageSettings();
  return settings.uiLanguageId;
}

/** The three form label buckets, the form/view name lists and diagnostic counters. */
export interface ImpersonatedTranslations {
  /** Form tab labels (elementType "Tab"). */
  tabs: FormLabelTranslationItemDto[];
  sections: FormLabelTranslationItemDto[];
  formColumns: FormLabelTranslationItemDto[];
  /** View names (savedquery.name). */
  viewNames: NameTranslationItemDto[];
  /** Form names (systemform.name). */
  formNames: NameTranslationItemDto[];
  formsTranslatable: number;
  formLabelsExtracted: number;
}

/**
 * Loads all impersonation-only translations for a table (form/view names and form tab/section/field
 * labels) in both the base and target language, by switching the user language once per language and
 * reading everything in that pass. Restores the original user language afterwards.
 */
export async function loadImpersonatedTranslations(
  entityLogicalName: string,
  baseLcid: number,
  targetLcid: number,
): Promise<ImpersonatedTranslations> {
  const settings = await getUserLanguageSettings();
  const lcids = baseLcid === targetLcid ? [baseLcid] : [baseLcid, targetLcid];
  const aggregated = new Map<string, AggregatedFormLabel>();
  const formNameAccumulators = new Map<string, NameAccumulator>();
  const viewNameAccumulators = new Map<string, NameAccumulator>();
  let formsTranslatable = 0;

  try {
    for (const lcid of lcids) {
      await setUserLanguage(settings.userId, lcid);
      await delay(LANGUAGE_SWITCH_DELAY_MS);

      const forms = await retrieveForms(entityLogicalName);
      formsTranslatable = forms.length;

      for (const form of forms) {
        accumulateName(formNameAccumulators, form.formid, FORM_TYPE_LABELS[form.type] ?? "Form", lcid, form.name);
        for (const label of extractLabels(form.formxml)) {
          const key = `${form.formid}:${label.objectId}`;
          let entry = aggregated.get(key);
          if (!entry) {
            entry = {
              formId: form.formid,
              formName: form.name,
              objectId: label.objectId,
              elementType: label.elementType,
              name: label.name,
              textByLcid: new Map<number, string>(),
            };
            aggregated.set(key, entry);
          }
          const text = label.labelsByLcid.get(lcid) ?? firstValue(label.labelsByLcid);
          if (text) {
            entry.textByLcid.set(lcid, text);
          }
        }
      }

      for (const view of await retrieveViews(entityLogicalName)) {
        accumulateName(
          viewNameAccumulators,
          view.savedqueryid,
          VIEW_TYPE_LABELS[view.querytype] ?? "View",
          lcid,
          view.name,
        );
      }
    }
  } finally {
    await restoreUserLanguage(settings);
  }

  const buckets: ImpersonatedTranslations = {
    tabs: [],
    sections: [],
    formColumns: [],
    viewNames: buildNameItems(viewNameAccumulators, VIEW_UPDATE_ENTITY, baseLcid, targetLcid),
    formNames: buildNameItems(formNameAccumulators, FORM_UPDATE_ENTITY, baseLcid, targetLcid),
    formsTranslatable,
    formLabelsExtracted: aggregated.size,
  };

  for (const entry of aggregated.values()) {
    const formName = formNameAccumulators.get(entry.formId);
    const item: FormLabelTranslationItemDto = {
      formId: entry.formId,
      formName: formName?.nameByLcid.get(baseLcid) ?? entry.formName,
      formNameLocalized: formName?.nameByLcid.get(targetLcid) ?? "",
      objectId: entry.objectId,
      logicalName: entry.name,
      defaultLabel: entry.textByLcid.get(baseLcid) ?? "",
      translatedLabel: entry.textByLcid.get(targetLcid) ?? "",
    };

    if (entry.elementType === "Tab") {
      buckets.tabs.push(item);
    } else if (entry.elementType === "Section") {
      buckets.sections.push(item);
    } else {
      buckets.formColumns.push(item);
    }
  }

  return buckets;
}

/**
 * Persists changed form labels for the target language. The base-language `formxml` is retrieved (so
 * unchanged elements keep their base labels), the target-language label is added to each changed element,
 * and the form is updated. The user language is switched to the base language during the operation and
 * restored afterwards. Individual form failures are reported via `collectError` without aborting the rest.
 */
export async function saveFormLabels(
  formLabels: FormLabelSaveItem[],
  targetLcid: number,
  baseLcid: number,
  collectError: (message: string) => void,
): Promise<void> {
  if (formLabels.length === 0) {
    return;
  }

  const settings = await getUserLanguageSettings();
  const groups = groupByForm(formLabels);

  try {
    // Retrieve/write in the base-language context so only the changed elements gain a target-language
    // override, rather than baking the connection language into every element.
    await setUserLanguage(settings.userId, baseLcid);
    await delay(LANGUAGE_SWITCH_DELAY_MS);

    for (const [formId, changes] of groups) {
      try {
        const form = await window.dataverseAPI.retrieve("systemform", formId, ["formxml"]);
        let formXml = (form as { formxml: string }).formxml;
        for (const change of changes) {
          formXml = applyLabel(formXml, change.objectId, targetLcid, change.text);
        }
        await window.dataverseAPI.update("systemform", formId, { formxml: formXml });
      } catch (error) {
        collectError(error instanceof Error ? error.message : String(error));
      }
    }
  } finally {
    await restoreUserLanguage(settings);
  }
}

/**
 * Persists changed form/view names for the target language. Each `name` field is localized per user
 * language, so the user language is switched to the TARGET language for the writes (this sets only that
 * language's variant, keeping the base-language name), then restored. Individual failures are reported via
 * `collectError` without aborting the rest.
 */
export async function saveRecordNames(
  names: NameTranslationSaveItem[],
  targetLcid: number,
  collectError: (message: string) => void,
): Promise<void> {
  if (names.length === 0) {
    return;
  }

  const settings = await getUserLanguageSettings();

  try {
    await setUserLanguage(settings.userId, targetLcid);
    await delay(LANGUAGE_SWITCH_DELAY_MS);

    for (const change of names) {
      try {
        await window.dataverseAPI.update(change.entitySet, change.recordId, { name: change.text });
      } catch (error) {
        collectError(error instanceof Error ? error.message : String(error));
      }
    }
  } finally {
    await restoreUserLanguage(settings);
  }
}

/** A form label aggregated across language passes. */
interface AggregatedFormLabel {
  formId: string;
  formName: string;
  objectId: string;
  elementType: "Tab" | "Section" | "Cell";
  name: string;
  textByLcid: Map<number, string>;
}

/** A record name (form/view) aggregated across language passes. */
interface NameAccumulator {
  recordId: string;
  context: string;
  nameByLcid: Map<number, string>;
}

function accumulateName(
  accumulators: Map<string, NameAccumulator>,
  recordId: string,
  context: string,
  lcid: number,
  name: string,
): void {
  let entry = accumulators.get(recordId);
  if (!entry) {
    entry = { recordId, context, nameByLcid: new Map<number, string>() };
    accumulators.set(recordId, entry);
  }
  entry.nameByLcid.set(lcid, name);
}

function buildNameItems(
  accumulators: Map<string, NameAccumulator>,
  entitySet: string,
  baseLcid: number,
  targetLcid: number,
): NameTranslationItemDto[] {
  return Array.from(accumulators.values())
    .map((entry) => ({
      entitySet,
      recordId: entry.recordId,
      context: entry.context,
      defaultLabel: entry.nameByLcid.get(baseLcid) ?? "",
      translatedLabel: entry.nameByLcid.get(targetLcid) ?? "",
    }))
    .sort((a, b) => a.defaultLabel.localeCompare(b.defaultLabel, "en"));
}

async function getCurrentUserId(): Promise<string> {
  if (cachedUserId) {
    return cachedUserId;
  }
  const whoAmI = await window.dataverseAPI.execute({ operationName: "WhoAmI", operationType: "function" });
  cachedUserId = whoAmI.UserId as string;
  return cachedUserId;
}

async function getUserLanguageSettings(): Promise<UserLanguageSettings> {
  const userId = await getCurrentUserId();
  const result = await window.dataverseAPI.queryData(
    `${USER_SETTINGS_ENTITY_SET}?$select=uilanguageid,localeid,helplanguageid&$filter=systemuserid eq ${userId}`,
  );
  const row = (result.value[0] ?? {}) as { uilanguageid?: number; localeid?: number; helplanguageid?: number };
  return {
    userId,
    uiLanguageId: row.uilanguageid ?? 1033,
    localeId: row.localeid ?? 1033,
    helpLanguageId: row.helplanguageid ?? 1033,
  };
}

function setUserLanguage(userId: string, lcid: number): Promise<void> {
  return window.dataverseAPI.update(USER_SETTINGS_ENTITY_SET, userId, {
    uilanguageid: lcid,
    localeid: lcid,
    helplanguageid: lcid,
  });
}

function restoreUserLanguage(settings: UserLanguageSettings): Promise<void> {
  return window.dataverseAPI.update(USER_SETTINGS_ENTITY_SET, settings.userId, {
    uilanguageid: settings.uiLanguageId,
    localeid: settings.localeId,
    helplanguageid: settings.helpLanguageId,
  });
}

async function retrieveForms(entityLogicalName: string): Promise<Array<SystemFormRow & { type: number }>> {
  const result = await window.dataverseAPI.queryData(
    `systemforms?$select=formid,name,type,formxml&$filter=objecttypecode eq '${entityLogicalName}'`,
  );
  const rows = result.value as unknown as Array<SystemFormRow & { type: number }>;
  return rows.filter((f) => TRANSLATABLE_FORM_TYPES.has(f.type));
}

async function retrieveViews(entityLogicalName: string): Promise<SavedQueryRow[]> {
  const result = await window.dataverseAPI.queryData(
    `savedqueries?$select=savedqueryid,name,querytype&$filter=returnedtypecode eq '${entityLogicalName}'`,
  );
  return result.value as unknown as SavedQueryRow[];
}

function groupByForm(formLabels: FormLabelSaveItem[]): Map<string, FormLabelSaveItem[]> {
  const groups = new Map<string, FormLabelSaveItem[]>();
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

function firstValue(map: Map<number, string>): string {
  for (const value of map.values()) {
    return value;
  }
  return "";
}

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
