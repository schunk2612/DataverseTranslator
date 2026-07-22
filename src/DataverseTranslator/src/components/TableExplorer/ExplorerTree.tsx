import {
  Input,
  Spinner,
  Tree,
  TreeItem,
  TreeItemLayout,
  makeStyles,
  mergeClasses,
  tokens,
  type TreeItemOpenChangeData,
  type TreeItemOpenChangeEvent,
} from "@fluentui/react-components";
import { LockClosedRegular } from "@fluentui/react-icons";
import { useEffect, useMemo, useState } from "react";
import { getGlobalOptionSets, getTables } from "../../services/dataverseService";
import { useTranslation } from "../../context/TranslationContext";
import type { OptionSetListItemDto, TableListItemDto } from "../../types/metadata";

const useStyles = makeStyles({
  root: {
    display: "flex",
    flexDirection: "column",
    height: "100%",
  },
  searchBar: {
    padding: tokens.spacingVerticalS,
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  fullWidth: {
    width: "100%",
  },
  message: {
    padding: tokens.spacingVerticalS,
  },
  errorMessage: {
    padding: tokens.spacingVerticalS,
    color: tokens.colorPaletteRedForeground1,
  },
  scroll: {
    overflowY: "auto",
    flexGrow: 1,
  },
  // Selection highlight: a brand accent bar plus a subtle brand-tinted background (readable in both themes).
  selected: {
    backgroundColor: tokens.colorBrandBackground2,
    fontWeight: tokens.fontWeightSemibold,
    borderRadius: tokens.borderRadiusMedium,
    boxShadow: `inset ${tokens.spacingHorizontalXXS} 0 0 0 ${tokens.colorBrandStroke1}`,
  },
  label: {
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
    lineHeight: tokens.lineHeightBase200,
  },
  displayRow: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    minWidth: 0,
  },
  displayName: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  technicalName: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase100,
    fontWeight: tokens.fontWeightRegular,
  },
  // Managed (non-editable) items: muted, not alarming — a small lock instead of a red tint.
  managed: {
    color: tokens.colorNeutralForeground3,
  },
  lockIcon: {
    flexShrink: 0,
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground3,
  },
  // Segmented "All / Editable" filter shown next to a group heading (pill with two options).
  segment: {
    display: "inline-flex",
    marginLeft: tokens.spacingHorizontalXS,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke1}`,
    borderRadius: tokens.borderRadiusCircular,
    overflow: "hidden",
    flexShrink: 0,
  },
  segmentButton: {
    border: "none",
    backgroundColor: "transparent",
    padding: `${tokens.spacingVerticalXXS} ${tokens.spacingHorizontalSNudge}`,
    cursor: "pointer",
    color: tokens.colorNeutralForeground3,
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    ":hover": {
      backgroundColor: tokens.colorNeutralBackground1Hover,
      color: tokens.colorNeutralForeground2,
    },
    ":focus-visible": {
      outline: `${tokens.strokeWidthThick} solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: `calc(-1 * ${tokens.strokeWidthThick})`,
    },
  },
  segmentButtonOn: {
    backgroundColor: tokens.colorBrandBackground,
    color: tokens.colorNeutralForegroundOnBrand,
    ":hover": {
      backgroundColor: tokens.colorBrandBackgroundHover,
      color: tokens.colorNeutralForegroundOnBrand,
    },
  },
});

/**
 * Renders a tree item label: the display name (with a lock icon for managed items) and the muted
 * technical (schema) name on the line below.
 */
function ItemLabel({ displayName, technicalName, locked }: { displayName: string; technicalName: string; locked: boolean }) {
  const styles = useStyles();
  return (
    <span className={styles.label}>
      <span className={styles.displayRow}>
        <span className={styles.displayName}>{displayName}</span>
        {locked && <LockClosedRegular className={styles.lockIcon} aria-label="Managed (read-only)" />}
      </span>
      <span className={styles.technicalName}>{technicalName}</span>
    </span>
  );
}

/**
 * Segmented "All / Editable" filter shown next to a group heading. Clicks are stopped from bubbling so
 * toggling does not also expand/collapse the tree branch.
 */
function EditableFilter({ onlyEditable, onChange }: { onlyEditable: boolean; onChange: (onlyEditable: boolean) => void }) {
  const styles = useStyles();
  return (
    <span
      className={styles.segment}
      role="group"
      aria-label="Filter by editability"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        className={mergeClasses(styles.segmentButton, !onlyEditable && styles.segmentButtonOn)}
        aria-pressed={!onlyEditable}
        onClick={() => onChange(false)}
      >
        All
      </button>
      <button
        type="button"
        className={mergeClasses(styles.segmentButton, onlyEditable && styles.segmentButtonOn)}
        aria-pressed={onlyEditable}
        onClick={() => onChange(true)}
      >
        Editable
      </button>
    </span>
  );
}

interface ExplorerTreeProps {
  /** The active Dataverse connection id, used to (re)load the tree whenever the connection changes. */
  connectionId: string | null;
}

/**
 * Left-hand navigation tree listing the connected organization's global option sets and tables.
 * Selecting a table loads its full translation set; selecting a global option set loads only its
 * translatable values.
 */
export function ExplorerTree({ connectionId }: ExplorerTreeProps) {
  const styles = useStyles();
  const { selection, selectTable, selectGlobalOptionSet } = useTranslation();

  const [tables, setTables] = useState<TableListItemDto[]>([]);
  const [optionSets, setOptionSets] = useState<OptionSetListItemDto[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [onlyEditableTables, setOnlyEditableTables] = useState(true);
  const [onlyEditableOptionSets, setOnlyEditableOptionSets] = useState(true);
  const [openItems, setOpenItems] = useState<Set<string>>(new Set(["tables", "optionsets"]));

  useEffect(() => {
    if (!connectionId) {
      return;
    }
    setIsLoading(true);
    setError(null);

    Promise.all([getTables(), getGlobalOptionSets()])
      .then(([tableList, optionSetList]) => {
        setTables(tableList);
        setOptionSets(optionSetList);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "The list could not be loaded.");
      })
      .finally(() => setIsLoading(false));
  }, [connectionId]);

  const filteredTables = useMemo(() => {
    const term = search.trim().toLowerCase();
    const byEditable = onlyEditableTables ? tables.filter((t) => t.isCustomizable) : tables;
    if (!term) {
      return byEditable;
    }
    return byEditable.filter(
      (t) => t.displayName.toLowerCase().includes(term) || t.logicalName.toLowerCase().includes(term),
    );
  }, [tables, search, onlyEditableTables]);

  const filteredOptionSets = useMemo(() => {
    const term = search.trim().toLowerCase();
    const byEditable = onlyEditableOptionSets ? optionSets.filter((o) => o.isCustomizable) : optionSets;
    if (!term) {
      return byEditable;
    }
    return byEditable.filter((o) => o.displayName.toLowerCase().includes(term) || o.name.toLowerCase().includes(term));
  }, [optionSets, search, onlyEditableOptionSets]);

  const handleOpenChange = (_event: TreeItemOpenChangeEvent, data: TreeItemOpenChangeData) => {
    setOpenItems((prev) => {
      const next = new Set(prev);
      if (data.open) {
        next.add(String(data.value));
      } else {
        next.delete(String(data.value));
      }
      return next;
    });
  };

  if (!connectionId) {
    return null;
  }

  return (
    <div className={styles.root}>
      <div className={styles.searchBar}>
        <Input
          placeholder="Search..."
          value={search}
          onChange={(_, data) => setSearch(data.value)}
          className={styles.fullWidth}
        />
      </div>

      {isLoading && <Spinner label="Loading..." className={styles.message} />}
      {error && <div className={styles.errorMessage}>{error}</div>}

      <div className={styles.scroll}>
        <Tree aria-label="Dataverse Explorer" openItems={openItems} onOpenChange={handleOpenChange}>
          <TreeItem itemType="branch" value="optionsets">
            <TreeItemLayout aside={<EditableFilter onlyEditable={onlyEditableOptionSets} onChange={setOnlyEditableOptionSets} />}>
              Global Options ({filteredOptionSets.length})
            </TreeItemLayout>
            <Tree>
              {filteredOptionSets.map((optionSet) => {
                const isSelected = selection?.kind === "globalOptionSet" && selection.name === optionSet.name;
                const locked = !optionSet.isCustomizable;
                return (
                  <TreeItem
                    key={optionSet.name}
                    itemType="leaf"
                    value={`optionset:${optionSet.name}`}
                    onClick={() => void selectGlobalOptionSet(optionSet.name, optionSet.displayName, optionSet.isCustomizable)}
                  >
                    <TreeItemLayout
                      aria-selected={isSelected}
                      className={mergeClasses(isSelected && styles.selected, locked && !isSelected && styles.managed)}
                    >
                      <ItemLabel displayName={optionSet.displayName} technicalName={optionSet.name} locked={locked} />
                    </TreeItemLayout>
                  </TreeItem>
                );
              })}
            </Tree>
          </TreeItem>

          <TreeItem itemType="branch" value="tables">
            <TreeItemLayout aside={<EditableFilter onlyEditable={onlyEditableTables} onChange={setOnlyEditableTables} />}>
              Tables ({filteredTables.length})
            </TreeItemLayout>
            <Tree>
              {filteredTables.map((table) => {
                const isSelected = selection?.kind === "table" && selection.logicalName === table.logicalName;
                const locked = !table.isCustomizable;
                return (
                  <TreeItem
                    key={table.logicalName}
                    itemType="leaf"
                    value={`table:${table.logicalName}`}
                    onClick={() => void selectTable(table.logicalName, table.displayName, table.isCustomizable)}
                  >
                    <TreeItemLayout
                      aria-selected={isSelected}
                      className={mergeClasses(isSelected && styles.selected, locked && !isSelected && styles.managed)}
                    >
                      <ItemLabel displayName={table.displayName} technicalName={table.logicalName} locked={locked} />
                    </TreeItemLayout>
                  </TreeItem>
                );
              })}
            </Tree>
          </TreeItem>
        </Tree>
      </div>
    </div>
  );
}
