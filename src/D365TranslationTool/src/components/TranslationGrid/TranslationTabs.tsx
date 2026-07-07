import {
  MessageBar,
  MessageBarBody,
  Spinner,
  Tab,
  TabList,
  type SelectTabData,
  type SelectTabEvent,
} from "@fluentui/react-components";
import { useState } from "react";
import { useTranslation } from "../../context/TranslationContext";
import type {
  ColumnTranslationItemDto,
  FormLabelTranslationItemDto,
  OptionSetValueTranslationItemDto,
  TranslationCategory,
} from "../../types/translation";
import { columnKey, formLabelKey, optionSetValueKey } from "../../types/translationKeys";
import { TranslationDataGrid, type TranslationGridRow } from "./TranslationDataGrid";

const CATEGORY_LABELS: Record<TranslationCategory, string> = {
  columns: "Spalten",
  forms: "Formulare",
  sections: "Sektionen",
  formColumns: "Formularspalten",
  optionSetValues: "Optionswerte",
};

/**
 * Tabbed view over the 5 translation categories (columns, forms, sections, form columns, option set
 * values) for the currently selected table or global option set.
 */
export function TranslationTabs() {
  const { selection, lcid, translationSet, isLoading, error, editColumn, editFormLabel, editOptionSetValue, getEditedValue } =
    useTranslation();
  const [category, setCategory] = useState<TranslationCategory>("columns");

  const handleSelect = (_event: SelectTabEvent, data: SelectTabData) => {
    setCategory(data.value as TranslationCategory);
  };

  if (!selection) {
    return (
      <div style={{ padding: "32px", color: "var(--colorNeutralForeground3)" }}>
        Bitte links eine Tabelle oder ein globales Optionset auswählen.
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: "32px" }}>
        <MessageBar intent="error">
          <MessageBarBody>{error}</MessageBarBody>
        </MessageBar>
      </div>
    );
  }

  if (lcid === null) {
    return (
      <div style={{ padding: "32px", color: "var(--colorNeutralForeground3)" }}>
        Bitte zuerst oben rechts eine Zielsprache auswählen.
      </div>
    );
  }

  if (isLoading || !translationSet) {
    return <Spinner label="Lade Übersetzungen..." style={{ padding: "32px" }} />;
  }

  const visibleCategories: TranslationCategory[] =
    selection.kind === "table" ? ["columns", "forms", "sections", "formColumns", "optionSetValues"] : ["optionSetValues"];

  const isFormCategory = category === "forms" || category === "sections" || category === "formColumns";
  const diagnostics = translationSet.diagnostics;
  const currentFormBucketEmpty =
    (category === "forms" && translationSet.forms.length === 0) ||
    (category === "sections" && translationSet.sections.length === 0) ||
    (category === "formColumns" && translationSet.formColumns.length === 0);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <TabList selectedValue={category} onTabSelect={handleSelect}>
        {visibleCategories.map((value) => (
          <Tab key={value} value={value}>
            {CATEGORY_LABELS[value]}
          </Tab>
        ))}
      </TabList>

      {isFormCategory && currentFormBucketEmpty && diagnostics && (
        <div style={{ padding: "8px 8px 0" }}>
          <MessageBar intent="info">
            <MessageBarBody>
              In den {diagnostics.formsTranslatable} übersetzbaren Formularen dieser Tabelle wurden keine Labels dieser
              Kategorie gefunden ({diagnostics.formLabelsExtracted} Label(s) insgesamt aus dem FormXML gelesen).
            </MessageBarBody>
          </MessageBar>
        </div>
      )}

      <div style={{ overflow: "auto", flex: 1 }}>
        {category === "columns" && (
          <TranslationDataGrid<ColumnTranslationItemDto>
            rows={translationSet.columns.map((item) => toColumnRow(item))}
            getEditedValue={getEditedValue}
            onEdit={editColumn}
            emptyMessage="Keine Spalten gefunden."
          />
        )}
        {category === "forms" && (
          <TranslationDataGrid<FormLabelTranslationItemDto>
            rows={translationSet.forms.map((item) => toFormLabelRow(item))}
            getEditedValue={getEditedValue}
            onEdit={editFormLabel}
            emptyMessage="Keine Formulare/Tabs gefunden."
          />
        )}
        {category === "sections" && (
          <TranslationDataGrid<FormLabelTranslationItemDto>
            rows={translationSet.sections.map((item) => toFormLabelRow(item))}
            getEditedValue={getEditedValue}
            onEdit={editFormLabel}
            emptyMessage="Keine Sektionen gefunden."
          />
        )}
        {category === "formColumns" && (
          <TranslationDataGrid<FormLabelTranslationItemDto>
            rows={translationSet.formColumns.map((item) => toFormLabelRow(item))}
            getEditedValue={getEditedValue}
            onEdit={editFormLabel}
            emptyMessage="Keine Formularspalten gefunden."
          />
        )}
        {category === "optionSetValues" && (
          <TranslationDataGrid<OptionSetValueTranslationItemDto>
            rows={translationSet.optionSetValues.map((item) => toOptionSetValueRow(item))}
            getEditedValue={getEditedValue}
            onEdit={editOptionSetValue}
            emptyMessage="Keine Optionswerte gefunden."
          />
        )}
      </div>
    </div>
  );
}

function toColumnRow(item: ColumnTranslationItemDto): TranslationGridRow<ColumnTranslationItemDto> {
  return {
    key: columnKey(item),
    logicalName: item.logicalName,
    defaultLabel: item.defaultLabel,
    translatedLabel: item.translatedLabel,
    original: item,
  };
}

function toFormLabelRow(item: FormLabelTranslationItemDto): TranslationGridRow<FormLabelTranslationItemDto> {
  return {
    key: formLabelKey(item),
    logicalName: item.logicalName,
    defaultLabel: item.defaultLabel,
    translatedLabel: item.translatedLabel,
    original: item,
  };
}

function toOptionSetValueRow(item: OptionSetValueTranslationItemDto): TranslationGridRow<OptionSetValueTranslationItemDto> {
  return {
    key: optionSetValueKey(item),
    logicalName: String(item.optionValue),
    defaultLabel: item.defaultLabel,
    translatedLabel: item.translatedLabel,
    original: item,
  };
}
