/**
 * Maps Dataverse locale IDs (LCIDs) to BCP-47 language tags for the languages Dataverse officially
 * supports, so a human readable name can be derived via {@link Intl.DisplayNames}. LCIDs not present
 * here fall back to a plain numeric label.
 */
const LCID_TO_BCP47: Readonly<Record<number, string>> = {
  1025: "ar", 1026: "bg", 1027: "ca", 1028: "zh-Hant", 1029: "cs", 1030: "da",
  1031: "de", 1032: "el", 1033: "en", 1035: "fi", 1036: "fr", 1037: "he",
  1038: "hu", 1040: "it", 1041: "ja", 1042: "ko", 1043: "nl", 1044: "nb",
  1045: "pl", 1046: "pt-BR", 1048: "ro", 1049: "ru", 1050: "hr", 1051: "sk",
  1053: "sv", 1054: "th", 1055: "tr", 1058: "uk", 1060: "sl", 1061: "et",
  1062: "lv", 1063: "lt", 1066: "vi", 1069: "eu", 1071: "mk", 1081: "hi",
  1086: "ms", 1087: "kk", 2052: "zh-Hans", 2070: "pt-PT", 2074: "sr-Latn",
  3082: "es", 9242: "sr-Latn-RS",
};

/**
 * Returns a human readable display name for a Dataverse language LCID, e.g. `"Deutsch (1031)"`.
 * Falls back to the raw LCID if the language is not in the known Dataverse language list.
 */
export function describeLanguage(lcid: number): string {
  const tag = LCID_TO_BCP47[lcid];
  if (!tag) {
    return String(lcid);
  }
  try {
    const displayNames = new Intl.DisplayNames(["de"], { type: "language" });
    const name = displayNames.of(tag);
    return name ? `${name} (${lcid})` : `${tag} (${lcid})`;
  } catch {
    return `${tag} (${lcid})`;
  }
}
