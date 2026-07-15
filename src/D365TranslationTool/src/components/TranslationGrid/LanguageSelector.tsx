import { Dropdown, Option } from "@fluentui/react-components";
import { useEffect, useState } from "react";
import { getLanguages, getUserUiLanguageCode } from "../../services/dataverseService";
import { useTranslation } from "../../context/TranslationContext";
import type { LanguageDto } from "../../types/metadata";

interface LanguageSelectorProps {
  /** The active Dataverse connection id, used to reload languages whenever the connection changes. */
  connectionId: string | null;
}

/**
 * Dropdown allowing the user to pick the target language for translation. Only languages installed in
 * the connected organization are offered; the organization's base language is excluded since it cannot
 * be a translation target.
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
        const targets = result.filter((l) => !l.isDefault);
        // Default to the user's Dynamics UI language when it is an available translation target,
        // otherwise fall back to the first target (the UI language may be the base language).
        const preferred = targets.find((l) => l.lcid === uiLcid) ?? targets[0];
        if (preferred) {
          setLcid(preferred.lcid);
        }
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Languages could not be loaded.");
      });
    // setLcid is stable (useCallback in context), safe to omit from deps to only re-run on connection change.
  }, [connectionId]);

  const targetLanguages = languages.filter((l) => !l.isDefault);
  const selected = targetLanguages.find((l) => l.lcid === lcid);

  if (error) {
    return <span style={{ color: "var(--colorPaletteRedForeground1)" }}>{error}</span>;
  }

  return (
    <Dropdown
      placeholder="Select target language"
      value={selected?.displayName ?? ""}
      selectedOptions={selected ? [String(selected.lcid)] : []}
      onOptionSelect={(_, data) => {
        if (data.optionValue) {
          setLcid(Number(data.optionValue));
        }
      }}
    >
      {targetLanguages.map((language) => (
        <Option key={language.lcid} value={String(language.lcid)}>
          {language.displayName}
        </Option>
      ))}
    </Dropdown>
  );
}
