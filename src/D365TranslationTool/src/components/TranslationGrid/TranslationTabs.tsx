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
  columns: "Columns",
  forms: "Forms",
  sections: "Sections",
  formColumns: "Form fields",
  optionSetValues: "Choice values",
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
        Please select a table or a global choice on the left.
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
        Please select a target language in the top right first.
      </div>
    );
  }

  if (isLoading || !translationSet) {
    return <Spinner label="Loading translations (switching language, this may take a moment)..." style={{ padding: "32px" }} />;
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
              No labels of this category were found in the {diagnostics.formsTranslatable} translatable form(s) of this
              table ({diagnostics.formLabelsExtracted} label(s) read from the form definition in total).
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
            emptyMessage="No columns found."
          />
        )}
        {category === "forms" && (
          <TranslationDataGrid<FormLabelTranslationItemDto>
            rows={translationSet.forms.map((item) => toFormLabelRow(item))}
            getEditedValue={getEditedValue}
            onEdit={editFormLabel}
            emptyMessage="No form tabs found."
          />
        )}
        {category === "sections" && (
          <TranslationDataGrid<FormLabelTranslationItemDto>
            rows={translationSet.sections.map((item) => toFormLabelRow(item))}
            getEditedValue={getEditedValue}
            onEdit={editFormLabel}
            emptyMessage="No sections found."
          />
        )}
        {category === "formColumns" && (
          <TranslationDataGrid<FormLabelTranslationItemDto>
            rows={translationSet.formColumns.map((item) => toFormLabelRow(item))}
            getEditedValue={getEditedValue}
            onEdit={editFormLabel}
            emptyMessage="No form fields found."
          />
        )}
        {category === "optionSetValues" && (
          <TranslationDataGrid<OptionSetValueTranslationItemDto>
            rows={translationSet.optionSetValues.map((item) => toOptionSetValueRow(item))}
            getEditedValue={getEditedValue}
            onEdit={editOptionSetValue}
            emptyMessage="No choice values found."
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
