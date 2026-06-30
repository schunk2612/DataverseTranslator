import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { ApiError, dataverseApiClient } from "../api/dataverseApiClient";
import type {
  ColumnTranslationItemDto,
  FormLabelTranslationItemDto,
  OptionSetValueTranslationItemDto,
  SaveTranslationsResultDto,
  TranslationSetDto,
} from "../types/translation";
import { columnKey, formLabelKey, optionSetValueKey } from "../types/translationKeys";
import { useSession } from "./SessionContext";

/** What is currently selected in the explorer tree: a table, or a single global option set. */
export type TranslationSelection =
  | { kind: "table"; logicalName: string; displayName: string }
  | { kind: "globalOptionSet"; name: string; displayName: string };

interface DirtyFormLabel {
  formId: string;
  objectId: string;
  text: string;
}

interface DirtyOptionSetValue {
  optionSetName: string | null;
  entityLogicalName: string | null;
  attributeLogicalName: string | null;
  optionValue: number;
  text: string;
}

interface TranslationContextValue {
  selection: TranslationSelection | null;
  lcid: number | null;
  translationSet: TranslationSetDto | null;
  isLoading: boolean;
  error: string | null;
  isDirty: boolean;
  isSaving: boolean;

  setLcid: (lcid: number) => void;
  selectTable: (logicalName: string, displayName: string) => Promise<void>;
  selectGlobalOptionSet: (name: string, displayName: string) => Promise<void>;

  editColumn: (item: ColumnTranslationItemDto, text: string) => void;
  editFormLabel: (item: FormLabelTranslationItemDto, text: string) => void;
  editOptionSetValue: (item: OptionSetValueTranslationItemDto, text: string) => void;
  getEditedValue: (key: string, fallback: string) => string;

  saveAndPublish: () => Promise<SaveTranslationsResultDto | null>;
}

const TranslationContext = createContext<TranslationContextValue | undefined>(undefined);

/**
 * Holds the currently selected table/option set, the target language, the loaded translation data and
 * the in-progress (unsaved) edits, and exposes the actions to load and persist translations.
 */
export function TranslationProvider({ children }: { children: ReactNode }) {
  const { session } = useSession();

  const [selection, setSelection] = useState<TranslationSelection | null>(null);
  const [lcid, setLcidState] = useState<number | null>(null);
  const [translationSet, setTranslationSet] = useState<TranslationSetDto | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [dirtyColumns, setDirtyColumns] = useState<Map<string, string>>(new Map());
  const [dirtyFormLabels, setDirtyFormLabels] = useState<Map<string, DirtyFormLabel>>(new Map());
  const [dirtyOptionSetValues, setDirtyOptionSetValues] = useState<Map<string, DirtyOptionSetValue>>(new Map());

  const resetDirty = useCallback(() => {
    setDirtyColumns(new Map());
    setDirtyFormLabels(new Map());
    setDirtyOptionSetValues(new Map());
  }, []);

  const loadTranslations = useCallback(
    async (nextSelection: TranslationSelection, nextLcid: number) => {
      if (!session) {
        return;
      }
      setIsLoading(true);
      setError(null);
      try {
        const data =
          nextSelection.kind === "table"
            ? await dataverseApiClient.getTableTranslations(session.sessionId, nextSelection.logicalName, nextLcid)
            : await dataverseApiClient.getGlobalOptionSetTranslations(session.sessionId, nextSelection.name, nextLcid);
        setTranslationSet(data);
        resetDirty();
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Die Übersetzungen konnten nicht geladen werden.");
        setTranslationSet(null);
      } finally {
        setIsLoading(false);
      }
    },
    [session, resetDirty],
  );

  const selectTable = useCallback(
    async (logicalName: string, displayName: string) => {
      const nextSelection: TranslationSelection = { kind: "table", logicalName, displayName };
      setSelection(nextSelection);
      if (lcid !== null) {
        await loadTranslations(nextSelection, lcid);
      }
    },
    [lcid, loadTranslations],
  );

  const selectGlobalOptionSet = useCallback(
    async (name: string, displayName: string) => {
      const nextSelection: TranslationSelection = { kind: "globalOptionSet", name, displayName };
      setSelection(nextSelection);
      if (lcid !== null) {
        await loadTranslations(nextSelection, lcid);
      }
    },
    [lcid, loadTranslations],
  );

  const setLcid = useCallback(
    (nextLcid: number) => {
      setLcidState(nextLcid);
      if (selection) {
        void loadTranslations(selection, nextLcid);
      }
    },
    [selection, loadTranslations],
  );

  const editColumn = useCallback((item: ColumnTranslationItemDto, text: string) => {
    setDirtyColumns((prev) => new Map(prev).set(columnKey(item), text));
  }, []);

  const editFormLabel = useCallback((item: FormLabelTranslationItemDto, text: string) => {
    setDirtyFormLabels((prev) =>
      new Map(prev).set(formLabelKey(item), { formId: item.formId, objectId: item.objectId, text }),
    );
  }, []);

  const editOptionSetValue = useCallback((item: OptionSetValueTranslationItemDto, text: string) => {
    setDirtyOptionSetValues((prev) =>
      new Map(prev).set(optionSetValueKey(item), {
        optionSetName: item.optionSetName,
        entityLogicalName: item.entityLogicalName,
        attributeLogicalName: item.attributeLogicalName,
        optionValue: item.optionValue,
        text,
      }),
    );
  }, []);

  const getEditedValue = useCallback(
    (key: string, fallback: string) =>
      dirtyColumns.get(key) ?? dirtyFormLabels.get(key)?.text ?? dirtyOptionSetValues.get(key)?.text ?? fallback,
    [dirtyColumns, dirtyFormLabels, dirtyOptionSetValues],
  );

  const saveAndPublish = useCallback(async (): Promise<SaveTranslationsResultDto | null> => {
    if (!session || !selection || lcid === null) {
      return null;
    }

    setIsSaving(true);
    setError(null);
    try {
      const request = {
        lcid,
        columns: Array.from(dirtyColumns.entries()).map(([logicalName, text]) => ({ logicalName, text })),
        formLabels: Array.from(dirtyFormLabels.values()),
        optionSetValues: Array.from(dirtyOptionSetValues.values()),
      };

      const result =
        selection.kind === "table"
          ? await dataverseApiClient.saveTableTranslations(session.sessionId, selection.logicalName, request)
          : await dataverseApiClient.saveGlobalOptionSetTranslations(session.sessionId, selection.name, request);

      if (result.success) {
        await loadTranslations(selection, lcid);
      }

      return result;
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Die Übersetzungen konnten nicht gespeichert werden.");
      return null;
    } finally {
      setIsSaving(false);
    }
  }, [session, selection, lcid, dirtyColumns, dirtyFormLabels, dirtyOptionSetValues, loadTranslations]);

  const isDirty = dirtyColumns.size > 0 || dirtyFormLabels.size > 0 || dirtyOptionSetValues.size > 0;

  const value = useMemo<TranslationContextValue>(
    () => ({
      selection,
      lcid,
      translationSet,
      isLoading,
      error,
      isDirty,
      isSaving,
      setLcid,
      selectTable,
      selectGlobalOptionSet,
      editColumn,
      editFormLabel,
      editOptionSetValue,
      getEditedValue,
      saveAndPublish,
    }),
    [
      selection,
      lcid,
      translationSet,
      isLoading,
      error,
      isDirty,
      isSaving,
      setLcid,
      selectTable,
      selectGlobalOptionSet,
      editColumn,
      editFormLabel,
      editOptionSetValue,
      getEditedValue,
      saveAndPublish,
    ],
  );

  return <TranslationContext.Provider value={value}>{children}</TranslationContext.Provider>;
}

/** Accesses the translation selection/edit state. Must be used within a {@link TranslationProvider}. */
export function useTranslation(): TranslationContextValue {
  const context = useContext(TranslationContext);
  if (!context) {
    throw new Error("useTranslation must be used within a TranslationProvider");
  }
  return context;
}
