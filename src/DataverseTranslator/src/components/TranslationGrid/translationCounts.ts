import type { TranslationCategory, TranslationSetDto } from "../../types/translation";

/** Translated-vs-total counts for a translation category (read-only, derived from the loaded set). */
export interface CategoryCount {
  /** Number of translatable items (those with a non-empty base label — nothing to translate otherwise). */
  total: number;
  /** Number of those items that have a non-empty translation in the selected language. */
  translated: number;
}

/** Items still open = have something to translate but no translation yet. */
export function openCount(count: CategoryCount): number {
  return count.total - count.translated;
}

const EMPTY: CategoryCount = { total: 0, translated: 0 };

/** Counts a list of default/translated label pairs, ignoring items whose base label is empty. */
function countLabels(items: ReadonlyArray<{ defaultLabel: string; translatedLabel: string }>): CategoryCount {
  let total = 0;
  let translated = 0;
  for (const item of items) {
    if (item.defaultLabel.trim() === "") {
      continue;
    }
    total += 1;
    if (item.translatedLabel.trim() !== "") {
      translated += 1;
    }
  }
  return { total, translated };
}

/** Counts the three table-metadata fields (display name, plural name, description). */
function countTableMetadata(set: TranslationSetDto): CategoryCount {
  const meta = set.tableMetadata;
  if (!meta) {
    return EMPTY;
  }
  return countLabels([
    { defaultLabel: meta.defaultDisplayName, translatedLabel: meta.translatedDisplayName },
    { defaultLabel: meta.defaultCollectionName, translatedLabel: meta.translatedCollectionName },
    { defaultLabel: meta.defaultDescription, translatedLabel: meta.translatedDescription },
  ]);
}

/** Computes translated/total counts per category from the already-loaded translation set. */
export function categoryCounts(set: TranslationSetDto): Record<TranslationCategory, CategoryCount> {
  return {
    metadata: countTableMetadata(set),
    columns: countLabels(set.columns),
    optionSetValues: countLabels(set.optionSetValues),
    views: countLabels(set.viewNames),
    forms: countLabels(set.formNames),
    tabs: countLabels(set.tabs),
    sections: countLabels(set.sections),
    formColumns: countLabels(set.formColumns),
  };
}

/** Sums the counts of the given categories into an overall progress figure. */
export function sumCounts(
  counts: Record<TranslationCategory, CategoryCount>,
  categories: readonly TranslationCategory[],
): CategoryCount {
  return categories.reduce<CategoryCount>(
    (acc, category) => ({
      total: acc.total + counts[category].total,
      translated: acc.translated + counts[category].translated,
    }),
    { total: 0, translated: 0 },
  );
}
