import {
  Input,
  Spinner,
  Switch,
  Tree,
  TreeItem,
  TreeItemLayout,
  type TreeItemOpenChangeData,
  type TreeItemOpenChangeEvent,
} from "@fluentui/react-components";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { getGlobalOptionSets, getTables } from "../../services/dataverseService";
import { useTranslation } from "../../context/TranslationContext";
import type { OptionSetListItemDto, TableListItemDto } from "../../types/metadata";

/** Visual highlight applied to the currently selected tree item so it stays easy to spot. */
function selectedLayoutStyle(isSelected: boolean): CSSProperties | undefined {
  return isSelected
    ? { backgroundColor: "var(--colorBrandBackground2)", fontWeight: 600, borderRadius: "4px" }
    : undefined;
}

/** Reddish tint marking a non-customizable (non-editable) option set when the "All" filter is active. */
const NON_EDITABLE_BACKGROUND = "#FFCDC4";
const NON_EDITABLE_FOREGROUND = "#3B0D05";
const NON_EDITABLE_MUTED_FOREGROUND = "#8A3B2E";

/**
 * Style for a table / option set row: the selection highlight takes precedence, otherwise a
 * non-customizable item is tinted red so it stands out as not editable.
 */
function itemLayoutStyle(isSelected: boolean, isCustomizable: boolean): CSSProperties | undefined {
  if (isSelected) {
    return selectedLayoutStyle(true);
  }
  if (!isCustomizable) {
    return { backgroundColor: NON_EDITABLE_BACKGROUND, color: NON_EDITABLE_FOREGROUND, borderRadius: "4px" };
  }
  return undefined;
}

/** Renders a tree item as its display name with the muted technical (schema) name on the line below. */
function itemLabel(displayName: string, technicalName: string, mutedColor = "var(--colorNeutralForeground3)") {
  return (
    <span style={{ display: "flex", flexDirection: "column", minWidth: 0, lineHeight: 1.25 }}>
      <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{displayName}</span>
      <span style={{ color: mutedColor, fontSize: "11px", fontWeight: 400 }}>{technicalName}</span>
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
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div style={{ padding: "8px" }}>
        <Input
          placeholder="Search..."
          value={search}
          onChange={(_, data) => setSearch(data.value)}
          style={{ width: "100%" }}
        />
      </div>

      {isLoading && <Spinner label="Loading..." style={{ padding: "8px" }} />}
      {error && <div style={{ color: "var(--colorPaletteRedForeground1)", padding: "8px" }}>{error}</div>}

      <div style={{ overflowY: "auto", flex: 1 }}>
        <Tree aria-label="Dataverse Explorer" openItems={openItems} onOpenChange={handleOpenChange}>
          <TreeItem itemType="branch" value="optionsets">
            <TreeItemLayout>Global Options ({filteredOptionSets.length})</TreeItemLayout>
            <Tree>
              <TreeItem itemType="leaf" value="optionsets-filter">
                <TreeItemLayout>
                  <Switch
                    checked={onlyEditableOptionSets}
                    label={onlyEditableOptionSets ? "Only Editable" : "All"}
                    onChange={(_, data) => setOnlyEditableOptionSets(data.checked)}
                  />
                </TreeItemLayout>
              </TreeItem>
              {filteredOptionSets.map((optionSet) => {
                const isSelected = selection?.kind === "globalOptionSet" && selection.name === optionSet.name;
                const nonEditable = !isSelected && !optionSet.isCustomizable;
                return (
                  <TreeItem
                    key={optionSet.name}
                    itemType="leaf"
                    value={`optionset:${optionSet.name}`}
                    onClick={() => void selectGlobalOptionSet(optionSet.name, optionSet.displayName, optionSet.isCustomizable)}
                  >
                    <TreeItemLayout
                      aria-selected={isSelected}
                      style={itemLayoutStyle(isSelected, optionSet.isCustomizable)}
                    >
                      {itemLabel(
                        optionSet.displayName,
                        optionSet.name,
                        nonEditable ? NON_EDITABLE_MUTED_FOREGROUND : undefined,
                      )}
                    </TreeItemLayout>
                  </TreeItem>
                );
              })}
            </Tree>
          </TreeItem>

          <TreeItem itemType="branch" value="tables">
            <TreeItemLayout>Tables ({filteredTables.length})</TreeItemLayout>
            <Tree>
              <TreeItem itemType="leaf" value="tables-filter">
                <TreeItemLayout>
                  <Switch
                    checked={onlyEditableTables}
                    label={onlyEditableTables ? "Only Editable" : "All"}
                    onChange={(_, data) => setOnlyEditableTables(data.checked)}
                  />
                </TreeItemLayout>
              </TreeItem>
              {filteredTables.map((table) => {
                const isSelected = selection?.kind === "table" && selection.logicalName === table.logicalName;
                const nonEditable = !isSelected && !table.isCustomizable;
                return (
                  <TreeItem
                    key={table.logicalName}
                    itemType="leaf"
                    value={`table:${table.logicalName}`}
                    onClick={() => void selectTable(table.logicalName, table.displayName, table.isCustomizable)}
                  >
                    <TreeItemLayout aria-selected={isSelected} style={itemLayoutStyle(isSelected, table.isCustomizable)}>
                      {itemLabel(
                        table.displayName,
                        table.logicalName,
                        nonEditable ? NON_EDITABLE_MUTED_FOREGROUND : undefined,
                      )}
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
