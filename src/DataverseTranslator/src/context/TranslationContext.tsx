import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import * as dataverseService from "../services/dataverseService";
import type {
  ColumnTranslationItemDto,
  FormLabelTranslationItemDto,
  NameTranslationItemDto,
  OptionSetValueTranslationItemDto,
  SaveTranslationsResultDto,
  TableMetadataDto,
  TableMetadataField,
  TableMetadataSaveItem,
  TranslationSetDto,
} from "../types/translation";
import { columnKey, formLabelKey, nameTranslationKey, optionSetValueKey } from "../types/translationKeys";

/** The loaded (server) target value for a table-metadata field, used to detect a revert to the original. */
function loadedMetadataValue(metadata: TableMetadataDto | undefined, field: TableMetadataField): string | undefined {
  switch (field) {
    case "displayName":
      return metadata?.translatedDisplayName;
    case "displayCollectionName":
      return metadata?.translatedCollectionName;
    case "description":
      return metadata?.translatedDescription;
    default:
      return undefined;
  }
}

/** What is currently selected in the explorer tree: a table, or a single global option set. */
export type TranslationSelection =
  | { kind: "table"; logicalName: string; displayName: string; isCustomizable: boolean }
  | { kind: "globalOptionSet"; name: string; displayName: string; isCustomizable: boolean };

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
  /** Edited target-language label, or undefined if the label was not changed. */
  label?: string;
  /** Edited target-language description, or undefined if the description was not changed. */
  description?: string;
}

interface DirtyRecordName {
  entitySet: string;
  recordId: string;
  text: string;
}

interface TranslationContextValue {
  selection: TranslationSelection | null;
  lcid: number | null;
  translationSet: TranslationSetDto | null;
  isLoading: boolean;
  error: string | null;
  isDirty: boolean;
  /** Read-only count of pending (unsaved) edits across all categories, for display in the UI. */
  dirtyCount: number;
  isSaving: boolean;
  /** True when the current selection is a managed option set that cannot be edited. */
  isReadOnly: boolean;

  setLcid: (lcid: number) => void;
  /** Discards all pending edits (reverts the UI to the loaded values) without touching the server. */
  discardChanges: () => void;
  selectTable: (logicalName: string, displayName: string, isCustomizable: boolean) => Promise<void>;
  selectGlobalOptionSet: (name: string, displayName: string, isCustomizable: boolean) => Promise<void>;

  editColumn: (item: ColumnTranslationItemDto, text: string) => void;
  editFormLabel: (item: FormLabelTranslationItemDto, text: string) => void;
  editOptionSetValueLabel: (item: OptionSetValueTranslationItemDto, text: string) => void;
  editOptionSetValueDescription: (item: OptionSetValueTranslationItemDto, text: string) => void;
  editOptionSetDisplayName: (text: string) => void;
  editTableMetadata: (field: TableMetadataField, text: string) => void;
  editRecordName: (item: NameTranslationItemDto, text: string) => void;
  getEditedValue: (key: string, fallback: string) => string;
  getOptionSetValueLabel: (item: OptionSetValueTranslationItemDto) => string;
  getOptionSetValueDescription: (item: OptionSetValueTranslationItemDto) => string;
  getOptionSetDisplayName: (fallback: string) => string;
  getTableMetadataValue: (field: TableMetadataField, fallback: string) => string;
  getRecordName: (item: NameTranslationItemDto) => string;

  saveAndPublish: () => Promise<SaveTranslationsResultDto | null>;
}

const TranslationContext = createContext<TranslationContextValue | undefined>(undefined);

/**
 * Holds the currently selected table/option set, the target language, the loaded translation data and
 * the in-progress (unsaved) edits, and exposes the actions to load and persist translations.
 */
export function TranslationProvider({ children }: { children: ReactNode }) {
  const [selection, setSelection] = useState<TranslationSelection | null>(null);
  const [lcid, setLcidState] = useState<number | null>(null);
  const [translationSet, setTranslationSet] = useState<TranslationSetDto | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [dirtyColumns, setDirtyColumns] = useState<Map<string, string>>(new Map());
  const [dirtyFormLabels, setDirtyFormLabels] = useState<Map<string, DirtyFormLabel>>(new Map());
  const [dirtyOptionSetValues, setDirtyOptionSetValues] = useState<Map<string, DirtyOptionSetValue>>(new Map());
  const [dirtyOptionSetDisplayName, setDirtyOptionSetDisplayName] = useState<string | undefined>(undefined);
  const [dirtyTableMetadata, setDirtyTableMetadata] = useState<TableMetadataSaveItem>({});
  const [dirtyRecordNames, setDirtyRecordNames] = useState<Map<string, DirtyRecordName>>(new Map());

  const resetDirty = useCallback(() => {
    setDirtyColumns(new Map());
    setDirtyFormLabels(new Map());
    setDirtyOptionSetValues(new Map());
    setDirtyOptionSetDisplayName(undefined);
    setDirtyTableMetadata({});
    setDirtyRecordNames(new Map());
  }, []);

  const loadTranslations = useCallback(
    async (nextSelection: TranslationSelection, nextLcid: number) => {
      setIsLoading(true);
      setError(null);
      try {
        const data =
          nextSelection.kind === "table"
            ? await dataverseService.getTableTranslations(nextSelection.logicalName, nextLcid)
            : await dataverseService.getGlobalOptionSetTranslations(nextSelection.name, nextLcid);
        setTranslationSet(data);
        resetDirty();
      } catch (err) {
        setError(err instanceof Error ? err.message : "The translations could not be loaded.");
        setTranslationSet(null);
      } finally {
        setIsLoading(false);
      }
    },
    [resetDirty],
  );

  const selectTable = useCallback(
    async (logicalName: string, displayName: string, isCustomizable: boolean) => {
      const nextSelection: TranslationSelection = { kind: "table", logicalName, displayName, isCustomizable };
      setSelection(nextSelection);
      if (lcid !== null) {
        await loadTranslations(nextSelection, lcid);
      }
    },
    [lcid, loadTranslations],
  );

  const selectGlobalOptionSet = useCallback(
    async (name: string, displayName: string, isCustomizable: boolean) => {
      const nextSelection: TranslationSelection = { kind: "globalOptionSet", name, displayName, isCustomizable };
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

  // Editing to a value that equals the loaded original removes the dirty entry instead of adding one, so
  // reverting a field brings the unsaved count back down (and keeps no-op edits out of the save request).
  const editColumn = useCallback((item: ColumnTranslationItemDto, text: string) => {
    setDirtyColumns((prev) => {
      const next = new Map(prev);
      if (text === item.translatedLabel) {
        next.delete(columnKey(item));
      } else {
        next.set(columnKey(item), text);
      }
      return next;
    });
  }, []);

  const editFormLabel = useCallback((item: FormLabelTranslationItemDto, text: string) => {
    setDirtyFormLabels((prev) => {
      const next = new Map(prev);
      if (text === item.translatedLabel) {
        next.delete(formLabelKey(item));
      } else {
        next.set(formLabelKey(item), { formId: item.formId, objectId: item.objectId, text });
      }
      return next;
    });
  }, []);

  const upsertOptionSetValue = useCallback(
    (item: OptionSetValueTranslationItemDto, patch: Partial<Pick<DirtyOptionSetValue, "label" | "description">>) => {
      setDirtyOptionSetValues((prev) => {
        const key = optionSetValueKey(item);
        const existing = prev.get(key);
        const mergedLabel = "label" in patch ? patch.label : existing?.label;
        const mergedDescription = "description" in patch ? patch.description : existing?.description;
        // A field back at its loaded value counts as unchanged; when both are unchanged, drop the entry.
        const label = mergedLabel === item.translatedLabel ? undefined : mergedLabel;
        const description = mergedDescription === item.translatedDescription ? undefined : mergedDescription;
        const next = new Map(prev);
        if (label === undefined && description === undefined) {
          next.delete(key);
        } else {
          next.set(key, {
            optionSetName: item.optionSetName,
            entityLogicalName: item.entityLogicalName,
            attributeLogicalName: item.attributeLogicalName,
            optionValue: item.optionValue,
            label,
            description,
          });
        }
        return next;
      });
    },
    [],
  );

  const editOptionSetValueLabel = useCallback(
    (item: OptionSetValueTranslationItemDto, text: string) => upsertOptionSetValue(item, { label: text }),
    [upsertOptionSetValue],
  );

  const editOptionSetValueDescription = useCallback(
    (item: OptionSetValueTranslationItemDto, text: string) => upsertOptionSetValue(item, { description: text }),
    [upsertOptionSetValue],
  );

  const getEditedValue = useCallback(
    (key: string, fallback: string) => dirtyColumns.get(key) ?? dirtyFormLabels.get(key)?.text ?? fallback,
    [dirtyColumns, dirtyFormLabels],
  );

  const getOptionSetValueLabel = useCallback(
    (item: OptionSetValueTranslationItemDto) =>
      dirtyOptionSetValues.get(optionSetValueKey(item))?.label ?? item.translatedLabel,
    [dirtyOptionSetValues],
  );

  const getOptionSetValueDescription = useCallback(
    (item: OptionSetValueTranslationItemDto) =>
      dirtyOptionSetValues.get(optionSetValueKey(item))?.description ?? item.translatedDescription,
    [dirtyOptionSetValues],
  );

  const editOptionSetDisplayName = useCallback(
    (text: string) =>
      setDirtyOptionSetDisplayName(text === translationSet?.optionSetHeader?.translatedDisplayName ? undefined : text),
    [translationSet],
  );

  const getOptionSetDisplayName = useCallback(
    (fallback: string) => dirtyOptionSetDisplayName ?? fallback,
    [dirtyOptionSetDisplayName],
  );

  const editTableMetadata = useCallback(
    (field: TableMetadataField, text: string) =>
      setDirtyTableMetadata((prev) => {
        const next = { ...prev };
        if (text === loadedMetadataValue(translationSet?.tableMetadata, field)) {
          delete next[field];
        } else {
          next[field] = text;
        }
        return next;
      }),
    [translationSet],
  );

  const getTableMetadataValue = useCallback(
    (field: TableMetadataField, fallback: string) => dirtyTableMetadata[field] ?? fallback,
    [dirtyTableMetadata],
  );

  const editRecordName = useCallback((item: NameTranslationItemDto, text: string) => {
    setDirtyRecordNames((prev) => {
      const next = new Map(prev);
      if (text === item.translatedLabel) {
        next.delete(nameTranslationKey(item));
      } else {
        next.set(nameTranslationKey(item), { entitySet: item.entitySet, recordId: item.recordId, text });
      }
      return next;
    });
  }, []);

  const getRecordName = useCallback(
    (item: NameTranslationItemDto) => dirtyRecordNames.get(nameTranslationKey(item))?.text ?? item.translatedLabel,
    [dirtyRecordNames],
  );

  const saveAndPublish = useCallback(async (): Promise<SaveTranslationsResultDto | null> => {
    if (!selection || lcid === null) {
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
        recordNames: Array.from(dirtyRecordNames.values()),
        tableMetadata: Object.keys(dirtyTableMetadata).length > 0 ? dirtyTableMetadata : undefined,
      };

      const result =
        selection.kind === "table"
          ? await dataverseService.saveTableTranslations(selection.logicalName, request)
          : await dataverseService.saveGlobalOptionSetTranslations(
              selection.name,
              lcid,
              request.optionSetValues,
              dirtyOptionSetDisplayName,
            );

      if (result.success) {
        await loadTranslations(selection, lcid);
      }

      return result;
    } catch (err) {
      setError(err instanceof Error ? err.message : "The translations could not be saved.");
      return null;
    } finally {
      setIsSaving(false);
    }
  }, [
    selection,
    lcid,
    dirtyColumns,
    dirtyFormLabels,
    dirtyOptionSetValues,
    dirtyOptionSetDisplayName,
    dirtyTableMetadata,
    dirtyRecordNames,
    loadTranslations,
  ]);

  const dirtyCount =
    dirtyColumns.size +
    dirtyFormLabels.size +
    dirtyOptionSetValues.size +
    dirtyRecordNames.size +
    Object.keys(dirtyTableMetadata).length +
    (dirtyOptionSetDisplayName !== undefined ? 1 : 0);

  const isDirty = dirtyCount > 0;

  const isReadOnly = selection !== null && !selection.isCustomizable;

  const value = useMemo<TranslationContextValue>(
    () => ({
      selection,
      lcid,
      translationSet,
      isLoading,
      error,
      isDirty,
      dirtyCount,
      isSaving,
      isReadOnly,
      setLcid,
      discardChanges: resetDirty,
      selectTable,
      selectGlobalOptionSet,
      editColumn,
      editFormLabel,
      editOptionSetValueLabel,
      editOptionSetValueDescription,
      editOptionSetDisplayName,
      editTableMetadata,
      editRecordName,
      getEditedValue,
      getOptionSetValueLabel,
      getOptionSetValueDescription,
      getOptionSetDisplayName,
      getTableMetadataValue,
      getRecordName,
      saveAndPublish,
    }),
    [
      selection,
      lcid,
      translationSet,
      isLoading,
      error,
      isDirty,
      dirtyCount,
      isSaving,
      isReadOnly,
      setLcid,
      resetDirty,
      selectTable,
      selectGlobalOptionSet,
      editColumn,
      editFormLabel,
      editOptionSetValueLabel,
      editOptionSetValueDescription,
      editOptionSetDisplayName,
      editTableMetadata,
      editRecordName,
      getEditedValue,
      getOptionSetValueLabel,
      getOptionSetValueDescription,
      getOptionSetDisplayName,
      getTableMetadataValue,
      getRecordName,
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
