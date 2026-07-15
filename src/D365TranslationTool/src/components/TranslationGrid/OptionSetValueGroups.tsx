import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, Text } from "@fluentui/react-components";
import type { OptionSetValueTranslationItemDto } from "../../types/translation";
import { OptionSetValueGrid } from "./OptionSetValueGrid";

interface OptionSetGroup {
  key: string;
  heading: string;
  items: OptionSetValueTranslationItemDto[];
}

/**
 * The option set heading: its display name in the selected language first, then the technical database
 * name in parentheses. Falls back to just the technical name when there is no distinct display name.
 */
function optionSetHeading(item: OptionSetValueTranslationItemDto): string {
  const display = item.optionSetDisplayLabel.trim();
  return display && display !== item.optionSetTechnicalName
    ? `${display} (${item.optionSetTechnicalName})`
    : item.optionSetTechnicalName;
}

/** Groups option values by their owning option set, preserving the order in which sets are first seen. */
function groupByOptionSet(items: OptionSetValueTranslationItemDto[]): OptionSetGroup[] {
  const groups: OptionSetGroup[] = [];
  const byKey = new Map<string, OptionSetGroup>();
  for (const item of items) {
    const key = item.attributeLogicalName ?? item.optionSetTechnicalName;
    let group = byKey.get(key);
    if (!group) {
      group = { key, heading: optionSetHeading(item), items: [] };
      byKey.set(key, group);
      groups.push(group);
    }
    group.items.push(item);
  }
  return groups;
}

/**
 * Renders a table's local option (choice) values grouped by their owning option set. Each option set is a
 * collapsible section (all expanded by default) headed by its display name (selected language) plus the
 * technical database name, with an editable grid of that set's values.
 */
export function OptionSetValueGroups({ items }: { items: OptionSetValueTranslationItemDto[] }) {
  if (items.length === 0) {
    return <div style={{ padding: "16px", color: "var(--colorNeutralForeground3)" }}>No choice values found.</div>;
  }

  const groups = groupByOptionSet(items);

  return (
    <Accordion multiple collapsible defaultOpenItems={groups.map((group) => group.key)}>
      {groups.map((group) => (
        <AccordionItem key={group.key} value={group.key}>
          <AccordionHeader>
            <Text weight="semibold">{group.heading}</Text>
          </AccordionHeader>
          <AccordionPanel>
            <OptionSetValueGrid items={group.items} />
          </AccordionPanel>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
