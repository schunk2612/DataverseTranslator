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
import { NavigationRegular, TranslateRegular } from "@fluentui/react-icons";
import { useEffect, useState } from "react";
import { useTranslation } from "../../context/TranslationContext";
import { describeLanguage } from "../../services/lcidLanguageNames";
import type {
  ColumnTranslationItemDto,
  FormLabelTranslationItemDto,
  NameTranslationItemDto,
  TranslationCategory,
} from "../../types/translation";
import { columnKey, formLabelKey, nameTranslationKey, optionSetValueKey } from "../../types/translationKeys";
import { ContextHeader } from "./ContextHeader";
import { EmptyState } from "./EmptyState";
import { FilterBar, type FilterMode } from "./FilterBar";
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
  loading: {
    padding: tokens.spacingVerticalXXXL,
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
    getRecordName,
    getOptionSetValueLabel,
    getOptionSetValueDescription,
  } = useTranslation();
  const [category, setCategory] = useState<TranslationCategory>("metadata");
  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const [filterText, setFilterText] = useState("");
  // Row keys frozen by the last "Only open"/"Only changed" click; null while the mode is "all". The
  // open/changed filter is applied as a snapshot rather than live — see changeFilterMode below.
  const [frozenKeys, setFrozenKeys] = useState<ReadonlySet<string> | null>(null);

  // Reset the grid filter whenever the selection or the active tab changes, so every category starts by
  // showing all of its rows. Otherwise a lingering "Only open/changed" filter can hide the rows of a
  // freshly opened tab (e.g. Form fields), which looks like the data is missing or does not save.
  useEffect(() => {
    setFilterMode("all");
    setFilterText("");
    setFrozenKeys(null);
  }, [selection, category]);

  const handleSelect = (_event: SelectTabEvent, data: SelectTabData) => {
    setCategory(data.value as TranslationCategory);
    setFilterMode("all");
    setFilterText("");
    setFrozenKeys(null);
  };

  if (!selection) {
    return <EmptyState icon={<NavigationRegular />} message="Please select a table or a global choice on the left." />;
  }

  if (error) {
    return (
      <div className={styles.bar}>
        <MessageBar intent="error">
          <MessageBarBody>{error}</MessageBarBody>
        </MessageBar>
      </div>
    );
  }

  if (lcid === null) {
    return <EmptyState icon={<TranslateRegular />} message="Please select a target language in the top right first." />;
  }

  if (isLoading || !translationSet) {
    return (
      <Spinner
        className={styles.loading}
        label="Loading translations (switching language, this may take a moment)..."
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

  // Apply the "Only open"/"Only changed" filter once, when its toggle is clicked, by freezing the set of
  // matching row keys for the active tab. Re-clicking recomputes it; "All" clears it. Because the filter
  // then checks frozen membership instead of the live status, a row no longer disappears the instant you
  // type the first character (open → changed) — you can finish every open field in place and re-click to
  // drop the ones you completed.
  const changeFilterMode = (nextMode: FilterMode) => {
    setFilterMode(nextMode);
    if (nextMode === "all") {
      setFrozenKeys(null);
      return;
    }
    const wantOpen = nextMode === "open";
    const keys = new Set<string>();
    const consider = (matches: boolean, key: string) => {
      if (matches) {
        keys.add(key);
      }
    };
    switch (activeCategory) {
      case "columns":
        for (const item of translationSet.columns) {
          const current = getEditedValue(columnKey(item), item.translatedLabel);
          consider(wantOpen ? current.trim() === "" : current !== item.translatedLabel, columnKey(item));
        }
        break;
      case "views":
      case "forms":
        for (const item of activeCategory === "views" ? translationSet.viewNames : translationSet.formNames) {
          const current = getRecordName(item);
          consider(wantOpen ? current.trim() === "" : current !== item.translatedLabel, nameTranslationKey(item));
        }
        break;
      case "tabs":
      case "sections":
      case "formColumns": {
        const items =
          activeCategory === "tabs"
            ? translationSet.tabs
            : activeCategory === "sections"
              ? translationSet.sections
              : translationSet.formColumns;
        for (const item of items) {
          const current = getEditedValue(formLabelKey(item), item.translatedLabel);
          consider(wantOpen ? current.trim() === "" : current !== item.translatedLabel, formLabelKey(item));
        }
        break;
      }
      case "optionSetValues":
        for (const item of translationSet.optionSetValues) {
          const label = getOptionSetValueLabel(item);
          const description = getOptionSetValueDescription(item);
          const changed = label !== item.translatedLabel || description !== item.translatedDescription;
          consider(wantOpen ? label.trim() === "" : changed, optionSetValueKey(item));
        }
        break;
    }
    setFrozenKeys(keys);
  };

  const counts = categoryCounts(translationSet);
  const overall = sumCounts(counts, visibleCategories);
  const title = selection.displayName;
  const technicalName = selection.kind === "table" ? selection.logicalName : selection.name;

  // Read-only, client-side filtering of the already-loaded rows (F11). The text filter applies live; the
  // open/changed filter checks the frozen snapshot captured by changeFilterMode, so editing a row does not
  // pull it out of view. `frozenKeys` is always set while the mode is not "all".
  const query = filterText.trim().toLowerCase();
  const matchesText = (...fields: string[]) => query === "" || fields.some((f) => f.toLowerCase().includes(query));
  const matchesFrozen = (key: string) => filterMode === "all" || (frozenKeys?.has(key) ?? false);

  const filterFormLabels = (items: FormLabelTranslationItemDto[]) =>
    items.filter((item) => {
      const current = getEditedValue(formLabelKey(item), item.translatedLabel);
      return (
        matchesFrozen(formLabelKey(item)) &&
        matchesText(item.logicalName, item.defaultLabel, current, item.formName)
      );
    });
  const filterNames = (items: NameTranslationItemDto[]) =>
    items.filter((item) => {
      const current = getRecordName(item);
      return matchesFrozen(nameTranslationKey(item)) && matchesText(item.context, item.defaultLabel, current);
    });
  const filteredColumns = translationSet.columns.filter((item) => {
    const current = getEditedValue(columnKey(item), item.translatedLabel);
    return matchesFrozen(columnKey(item)) && matchesText(item.logicalName, item.defaultLabel, current);
  });
  const filteredOptionSetValues = translationSet.optionSetValues.filter((item) => {
    const label = getOptionSetValueLabel(item);
    const description = getOptionSetValueDescription(item);
    return (
      matchesFrozen(optionSetValueKey(item)) &&
      matchesText(String(item.optionValue), item.defaultLabel, label, item.defaultDescription, description)
    );
  });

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

      {activeCategory !== "metadata" && (
        <FilterBar mode={filterMode} onModeChange={changeFilterMode} text={filterText} onTextChange={setFilterText} />
      )}

      <div className={styles.scroll}>
        {activeCategory === "metadata" && translationSet.tableMetadata && (
          <TableMetadataPanel metadata={translationSet.tableMetadata} />
        )}
        {activeCategory === "columns" && (
          <TranslationDataGrid<ColumnTranslationItemDto>
            rows={filteredColumns.map((item) => toColumnRow(item))}
            getEditedValue={getEditedValue}
            onEdit={editColumn}
            emptyMessage="No columns match the filter."
            readOnly={isReadOnly}
          />
        )}
        {activeCategory === "views" && (
          <NameTranslationGrid
            items={filterNames(translationSet.viewNames)}
            contextHeader="View type"
            emptyMessage="No views match the filter."
          />
        )}
        {activeCategory === "forms" && (
          <NameTranslationGrid
            items={filterNames(translationSet.formNames)}
            contextHeader="Form type"
            emptyMessage="No forms match the filter."
          />
        )}
        {activeCategory === "tabs" && (
          <FormLabelGroups items={filterFormLabels(translationSet.tabs)} emptyMessage="No form tabs match the filter." />
        )}
        {activeCategory === "sections" && (
          <FormLabelGroups
            items={filterFormLabels(translationSet.sections)}
            emptyMessage="No sections match the filter."
          />
        )}
        {activeCategory === "formColumns" && (
          <FormLabelGroups
            items={filterFormLabels(translationSet.formColumns)}
            emptyMessage="No form fields match the filter."
          />
        )}
        {activeCategory === "optionSetValues" &&
          (selection.kind === "table" ? (
            <OptionSetValueGroups items={filteredOptionSetValues} />
          ) : (
            <OptionSetValueGrid items={filteredOptionSetValues} />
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
