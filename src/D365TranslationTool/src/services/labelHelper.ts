/**
 * Returns the localized text of `label` for the given LCID, or an empty string if no localized label
 * exists for that language.
 */
export function getText(label: DataverseAPI.Label | null | undefined, lcid: number): string {
  const localized = label?.LocalizedLabels.find((l) => l.LanguageCode === lcid);
  return localized?.Label ?? "";
}

/**
 * Returns the localized text of `label` for the organization's base language, falling back to the
 * user-localized label if no label exists for that exact LCID.
 */
export function getDefaultText(label: DataverseAPI.Label | null | undefined, baseLcid: number): string {
  const text = getText(label, baseLcid);
  return text.length > 0 ? text : (label?.UserLocalizedLabel?.Label ?? "");
}

/**
 * Creates a new {@link DataverseAPI.Label} containing a single localized label for the given LCID and
 * text, suitable for a merge-labels style update request.
 */
export function createSingleLanguageLabel(text: string, lcid: number): DataverseAPI.Label {
  return {
    LocalizedLabels: [{ Label: text, LanguageCode: lcid }],
    UserLocalizedLabel: { Label: text, LanguageCode: lcid },
  };
}

/**
 * Returns a copy of `existing` in which only the localized label for `lcid` is set to `text`; every other
 * language's label is preserved unchanged.
 *
 * The retrieve-modify-PUT metadata endpoints (attributes, entities, option sets) must be given the FULL
 * set of localized labels: replacing the whole {@link DataverseAPI.Label} with just one language drops the
 * others (including the organization's base language), which `MergeLabels` does not reliably prevent on
 * these PUT paths. Merging the change into the retrieved label keeps all untouched languages intact.
 */
export function setLocalizedLabel(
  existing: DataverseAPI.Label | null | undefined,
  lcid: number,
  text: string,
): DataverseAPI.Label {
  const preserved = (existing?.LocalizedLabels ?? []).filter((l) => l.LanguageCode !== lcid);
  const updated: DataverseAPI.LocalizedLabel = { Label: text, LanguageCode: lcid };
  return {
    LocalizedLabels: [...preserved, updated],
    UserLocalizedLabel: updated,
  };
}
