import {
  Field,
  Input,
  MessageBar,
  MessageBarBody,
  Spinner,
  Tab,
  TabList,
  Text,
  type SelectTabData,
  type SelectTabEvent,
} from "@fluentui/react-components";
import { useState } from "react";
import { useTranslation } from "../../context/TranslationContext";
import type { ColumnTranslationItemDto, TranslationCategory } from "../../types/translation";
import { columnKey } from "../../types/translationKeys";
import { FormLabelGroups } from "./FormLabelGroups";
import { NameTranslationGrid } from "./NameTranslationGrid";
import { OptionSetValueGrid } from "./OptionSetValueGrid";
import { OptionSetValueGroups } from "./OptionSetValueGroups";
import { TableMetadataPanel } from "./TableMetadataPanel";
import { TranslationDataGrid, type TranslationGridRow } from "./TranslationDataGrid";

const CATEGORY_LABELS: Record<TranslationCategory, string> = {
  metadata: "Meta Data",
  columns: "Columns",
  optionSetValues: "Options",
  views: "Views",
  forms: "Forms",
  tabs: "Tabs",
  sections: "Sections",
  formColumns: "Form fields",
};

/**
 * Tabbed view over the translation categories (meta data, columns, options, and the form-based tabs /
 * sections / form fields) for the currently selected table, or just the options for a global option set.
 */
export function TranslationTabs() {
  const {
    selection,
    lcid,
    translationSet,
    isLoading,
    error,
    isReadOnly,
    editColumn,
    getEditedValue,
    editOptionSetDisplayName,
    getOptionSetDisplayName,
  } = useTranslation();
  const [category, setCategory] = useState<TranslationCategory>("metadata");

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
    selection.kind === "table"
      ? ["metadata", "columns", "optionSetValues", "views", "forms", "tabs", "sections", "formColumns"]
      : ["optionSetValues"];

  // Keep the selected tab valid: a global option set only exposes "Options", so fall back to the
  // first visible category when the remembered tab (e.g. "columns") is not available for this selection.
  const activeCategory = visibleCategories.includes(category) ? category : visibleCategories[0];

  const isFormCategory =
    activeCategory === "tabs" || activeCategory === "sections" || activeCategory === "formColumns";
  const diagnostics = translationSet.diagnostics;
  const currentFormBucketEmpty =
    (activeCategory === "tabs" && translationSet.tabs.length === 0) ||
    (activeCategory === "sections" && translationSet.sections.length === 0) ||
    (activeCategory === "formColumns" && translationSet.formColumns.length === 0);

  const header = translationSet.optionSetHeader;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <TabList selectedValue={activeCategory} onTabSelect={handleSelect}>
        {visibleCategories.map((value) => (
          <Tab key={value} value={value}>
            {CATEGORY_LABELS[value]}
          </Tab>
        ))}
      </TabList>

      {isReadOnly && (
        <div style={{ padding: "8px 8px 0" }}>
          <MessageBar intent="warning">
            <MessageBarBody>This item is managed and cannot be edited. All fields are read-only.</MessageBarBody>
          </MessageBar>
        </div>
      )}

      {activeCategory === "optionSetValues" && header && (
        <div style={{ padding: "12px 8px 4px", display: "flex", flexDirection: "column", gap: "6px" }}>
          <Text weight="semibold">{header.name}</Text>
          <div style={{ display: "flex", gap: "16px", alignItems: "end", flexWrap: "wrap" }}>
            <Field label="Display name (default language)" style={{ minWidth: "240px" }}>
              <Input value={header.defaultDisplayName} readOnly />
            </Field>
            <Field label="Display name (selected language)" style={{ minWidth: "240px" }}>
              <Input
                readOnly={isReadOnly}
                value={getOptionSetDisplayName(header.translatedDisplayName)}
                onChange={(_, data) => editOptionSetDisplayName(data.value)}
              />
            </Field>
          </div>
        </div>
      )}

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
        {activeCategory === "metadata" && translationSet.tableMetadata && (
          <TableMetadataPanel metadata={translationSet.tableMetadata} />
        )}
        {activeCategory === "columns" && (
          <TranslationDataGrid<ColumnTranslationItemDto>
            rows={translationSet.columns.map((item) => toColumnRow(item))}
            getEditedValue={getEditedValue}
            onEdit={editColumn}
            emptyMessage="No columns found."
            readOnly={isReadOnly}
          />
        )}
        {activeCategory === "views" && (
          <NameTranslationGrid
            items={translationSet.viewNames}
            contextHeader="View type"
            emptyMessage="No views found."
          />
        )}
        {activeCategory === "forms" && (
          <NameTranslationGrid
            items={translationSet.formNames}
            contextHeader="Form type"
            emptyMessage="No forms found."
          />
        )}
        {activeCategory === "tabs" && (
          <FormLabelGroups items={translationSet.tabs} emptyMessage="No form tabs found." />
        )}
        {activeCategory === "sections" && (
          <FormLabelGroups items={translationSet.sections} emptyMessage="No sections found." />
        )}
        {activeCategory === "formColumns" && (
          <FormLabelGroups items={translationSet.formColumns} emptyMessage="No form fields found." />
        )}
        {activeCategory === "optionSetValues" &&
          (selection.kind === "table" ? (
            <OptionSetValueGroups items={translationSet.optionSetValues} />
          ) : (
            <OptionSetValueGrid items={translationSet.optionSetValues} />
          ))}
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
