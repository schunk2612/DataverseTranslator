import {
  CounterBadge,
  Field,
  Input,
  MessageBar,
  MessageBarBody,
  Spinner,
  Tab,
  TabList,
  Text,
  makeStyles,
  tokens,
  type SelectTabData,
  type SelectTabEvent,
} from "@fluentui/react-components";
import { useState } from "react";
import { useTranslation } from "../../context/TranslationContext";
import { describeLanguage } from "../../services/lcidLanguageNames";
import type { ColumnTranslationItemDto, TranslationCategory } from "../../types/translation";
import { columnKey } from "../../types/translationKeys";
import { ContextHeader } from "./ContextHeader";
import { FormLabelGroups } from "./FormLabelGroups";
import { NameTranslationGrid } from "./NameTranslationGrid";
import { OptionSetValueGrid } from "./OptionSetValueGrid";
import { OptionSetValueGroups } from "./OptionSetValueGroups";
import { TableMetadataPanel } from "./TableMetadataPanel";
import { categoryCounts, openCount, sumCounts, type CategoryCount } from "./translationCounts";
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

const useStyles = makeStyles({
  root: {
    display: "flex",
    flexDirection: "column",
    height: "100%",
  },
  placeholder: {
    padding: tokens.spacingVerticalXXXL,
    color: tokens.colorNeutralForeground3,
  },
  tabList: {
    paddingLeft: tokens.spacingHorizontalM,
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  tabLabel: {
    display: "inline-flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
  },
  bar: {
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalS} 0`,
  },
  optionSetHeader: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalXS,
    padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalS} ${tokens.spacingVerticalXS}`,
  },
  optionSetFields: {
    display: "flex",
    gap: tokens.spacingHorizontalL,
    alignItems: "end",
    flexWrap: "wrap",
  },
  field: {
    minWidth: "240px",
  },
  scroll: {
    overflow: "auto",
    flexGrow: 1,
  },
});

/**
 * Tabbed view over the translation categories (meta data, columns, options, and the form-based tabs /
 * sections / form fields) for the currently selected table, or just the options for a global option set.
 */
export function TranslationTabs() {
  const styles = useStyles();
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
    return <div className={styles.placeholder}>Please select a table or a global choice on the left.</div>;
  }

  if (error) {
    return (
      <div style={{ padding: tokens.spacingVerticalXXXL }}>
        <MessageBar intent="error">
          <MessageBarBody>{error}</MessageBarBody>
        </MessageBar>
      </div>
    );
  }

  if (lcid === null) {
    return <div className={styles.placeholder}>Please select a target language in the top right first.</div>;
  }

  if (isLoading || !translationSet) {
    return (
      <Spinner
        label="Loading translations (switching language, this may take a moment)..."
        style={{ padding: tokens.spacingVerticalXXXL }}
      />
    );
  }

  const visibleCategories: TranslationCategory[] =
    selection.kind === "table"
      ? ["metadata", "columns", "optionSetValues", "views", "forms", "tabs", "sections", "formColumns"]
      : ["optionSetValues"];

  // Keep the selected tab valid: a global option set only exposes "Options", so fall back to the
  // first visible category when the remembered tab (e.g. "columns") is not available for this selection.
  const activeCategory = visibleCategories.includes(category) ? category : visibleCategories[0];

  const counts = categoryCounts(translationSet);
  const overall = sumCounts(counts, visibleCategories);
  const title = selection.displayName;
  const technicalName = selection.kind === "table" ? selection.logicalName : selection.name;

  const isFormCategory =
    activeCategory === "tabs" || activeCategory === "sections" || activeCategory === "formColumns";
  const diagnostics = translationSet.diagnostics;
  const currentFormBucketEmpty =
    (activeCategory === "tabs" && translationSet.tabs.length === 0) ||
    (activeCategory === "sections" && translationSet.sections.length === 0) ||
    (activeCategory === "formColumns" && translationSet.formColumns.length === 0);

  const header = translationSet.optionSetHeader;

  return (
    <div className={styles.root}>
      <ContextHeader
        title={title}
        technicalName={technicalName}
        targetLanguage={describeLanguage(lcid)}
        count={overall}
      />

      <TabList className={styles.tabList} selectedValue={activeCategory} onTabSelect={handleSelect}>
        {visibleCategories.map((value) => (
          <Tab key={value} value={value}>
            <span className={styles.tabLabel}>
              {CATEGORY_LABELS[value]}
              <TabCount count={counts[value]} />
            </span>
          </Tab>
        ))}
      </TabList>

      {isReadOnly && (
        <div className={styles.bar}>
          <MessageBar intent="warning">
            <MessageBarBody>This item is managed and cannot be edited. All fields are read-only.</MessageBarBody>
          </MessageBar>
        </div>
      )}

      {activeCategory === "optionSetValues" && header && (
        <div className={styles.optionSetHeader}>
          <Text weight="semibold">{header.name}</Text>
          <div className={styles.optionSetFields}>
            <Field label="Display name (default language)" className={styles.field}>
              <Input value={header.defaultDisplayName} readOnly />
            </Field>
            <Field label="Display name (selected language)" className={styles.field}>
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
        <div className={styles.bar}>
          <MessageBar intent="info">
            <MessageBarBody>
              No labels of this category were found in the {diagnostics.formsTranslatable} translatable form(s) of this
              table ({diagnostics.formLabelsExtracted} label(s) read from the form definition in total).
            </MessageBarBody>
          </MessageBar>
        </div>
      )}

      <div className={styles.scroll}>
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
          <NameTranslationGrid items={translationSet.viewNames} contextHeader="View type" emptyMessage="No views found." />
        )}
        {activeCategory === "forms" && (
          <NameTranslationGrid items={translationSet.formNames} contextHeader="Form type" emptyMessage="No forms found." />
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

/** A per-tab count badge: the category's translatable total, highlighted while items are still open. */
function TabCount({ count }: { count: CategoryCount }) {
  if (count.total === 0) {
    return null;
  }
  const open = openCount(count);
  return (
    <CounterBadge
      count={count.total}
      size="small"
      appearance={open > 0 ? "filled" : "ghost"}
      color="informative"
      aria-label={`${count.translated} of ${count.total} translated`}
    />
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
