import { Dropdown, Option } from "@fluentui/react-components";
import { useEffect, useState } from "react";
import { getLanguages, getUserUiLanguageCode } from "../../services/dataverseService";
import { useTranslation } from "../../context/TranslationContext";
import type { LanguageDto } from "../../types/metadata";

interface LanguageSelectorProps {
  /** The active Dataverse connection id, used to reload languages whenever the connection changes. */
  connectionId: string | null;
}

/** The dropdown text for a language, marking the organization's base language. */
function languageLabel(language: LanguageDto): string {
  return language.isDefault ? `${language.displayName} (base language)` : language.displayName;
}

/**
 * Dropdown allowing the user to pick the language to translate into. Every language installed in the
 * connected organization is offered, including the organization's base language (editing it changes the
 * base-language labels directly).
 */
export function LanguageSelector({ connectionId }: LanguageSelectorProps) {
  const { lcid, setLcid } = useTranslation();
  const [languages, setLanguages] = useState<LanguageDto[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!connectionId) {
      return;
    }

    Promise.all([getLanguages(), getUserUiLanguageCode()])
      .then(([result, uiLcid]) => {
        setLanguages(result);
        // Default to the user's Dynamics UI language (now always selectable, including the base
        // language); fall back to the first language if the UI language is not installed.
        const preferred = result.find((l) => l.lcid === uiLcid) ?? result[0];
        if (preferred) {
          setLcid(preferred.lcid);
        }
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Languages could not be loaded.");
      });
    // setLcid is stable (useCallback in context), safe to omit from deps to only re-run on connection change.
  }, [connectionId]);

  const selected = languages.find((l) => l.lcid === lcid);

  if (error) {
    return <span style={{ color: "var(--colorPaletteRedForeground1)" }}>{error}</span>;
  }

  return (
    <Dropdown
      placeholder="Select language"
      value={selected ? languageLabel(selected) : ""}
      selectedOptions={selected ? [String(selected.lcid)] : []}
      onOptionSelect={(_, data) => {
        if (data.optionValue) {
          setLcid(Number(data.optionValue));
        }
      }}
    >
      {languages.map((language) => (
        <Option key={language.lcid} value={String(language.lcid)} text={languageLabel(language)}>
          {languageLabel(language)}
        </Option>
      ))}
    </Dropdown>
  );
}
