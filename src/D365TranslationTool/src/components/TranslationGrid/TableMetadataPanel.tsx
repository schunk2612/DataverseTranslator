import { Field, Input, Textarea } from "@fluentui/react-components";
import { useTranslation } from "../../context/TranslationContext";
import type { TableMetadataDto } from "../../types/translation";

/**
 * Editable panel for the table-level metadata: display name, plural (collection) name and description.
 * Each field shows the base-language text (read-only) next to the selected target-language text (editable).
 */
export function TableMetadataPanel({ metadata }: { metadata: TableMetadataDto }) {
  const { isReadOnly, editTableMetadata, getTableMetadataValue } = useTranslation();

  return (
    <div style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "20px", maxWidth: "760px" }}>
      <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
        <Field label="Display name (default language)" style={{ flex: 1, minWidth: "240px" }}>
          <Input value={metadata.defaultDisplayName} readOnly />
        </Field>
        <Field label="Display name (selected language)" style={{ flex: 1, minWidth: "240px" }}>
          <Input
            readOnly={isReadOnly}
            value={getTableMetadataValue("displayName", metadata.translatedDisplayName)}
            onChange={(_, data) => editTableMetadata("displayName", data.value)}
          />
        </Field>
      </div>

      <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
        <Field label="Plural name (default language)" style={{ flex: 1, minWidth: "240px" }}>
          <Input value={metadata.defaultCollectionName} readOnly />
        </Field>
        <Field label="Plural name (selected language)" style={{ flex: 1, minWidth: "240px" }}>
          <Input
            readOnly={isReadOnly}
            value={getTableMetadataValue("displayCollectionName", metadata.translatedCollectionName)}
            onChange={(_, data) => editTableMetadata("displayCollectionName", data.value)}
          />
        </Field>
      </div>

      <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
        <Field label="Description (default language)" style={{ flex: 1, minWidth: "240px" }}>
          <Textarea value={metadata.defaultDescription} readOnly resize="vertical" rows={3} />
        </Field>
        <Field label="Description (selected language)" style={{ flex: 1, minWidth: "240px" }}>
          <Textarea
            readOnly={isReadOnly}
            resize="vertical"
            rows={3}
            value={getTableMetadataValue("description", metadata.translatedDescription)}
            onChange={(_, data) => editTableMetadata("description", data.value)}
          />
        </Field>
      </div>
    </div>
  );
}
