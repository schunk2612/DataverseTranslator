import { Dropdown, Option } from "@fluentui/react-components";
import { useEffect, useState } from "react";
import { ApiError, dataverseApiClient } from "../../api/dataverseApiClient";
import { useSession } from "../../context/SessionContext";
import { useTranslation } from "../../context/TranslationContext";
import type { LanguageDto } from "../../types/metadata";

/**
 * Dropdown allowing the user to pick the target language for translation. Only languages installed in
 * the connected organization are offered; the organization's base language is excluded since it cannot
 * be a translation target.
 */
export function LanguageSelector() {
  const { session } = useSession();
  const { lcid, setLcid } = useTranslation();
  const [languages, setLanguages] = useState<LanguageDto[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!session) {
      return;
    }
    dataverseApiClient
      .getLanguages(session.sessionId)
      .then((result) => {
        setLanguages(result);
        const firstTarget = result.find((l) => !l.isDefault);
        if (firstTarget) {
          setLcid(firstTarget.lcid);
        }
      })
      .catch((err: unknown) => {
        setError(err instanceof ApiError ? err.message : "Sprachen konnten nicht geladen werden.");
      });
    // setLcid is stable (useCallback in context), safe to omit from deps to only re-run on session change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  const targetLanguages = languages.filter((l) => !l.isDefault);
  const selected = targetLanguages.find((l) => l.lcid === lcid);

  if (error) {
    return <span style={{ color: "var(--colorPaletteRedForeground1)" }}>{error}</span>;
  }

  return (
    <Dropdown
      placeholder="Zielsprache wählen"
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
