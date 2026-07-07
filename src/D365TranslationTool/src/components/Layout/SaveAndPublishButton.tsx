import { Button, MessageBar, MessageBarBody, Spinner } from "@fluentui/react-components";
import { ArrowSyncCircleRegular } from "@fluentui/react-icons";
import { useState } from "react";
import { useTranslation } from "../../context/TranslationContext";

/**
 * Persists and publishes the unsaved changes for the currently selected table or global option set.
 * Disabled when nothing is selected or there are no unsaved edits.
 */
export function SaveAndPublishButton() {
  const { selection, isDirty, isSaving, saveAndPublish } = useTranslation();
  const [feedback, setFeedback] = useState<{ intent: "success" | "error"; message: string } | null>(null);

  const handleClick = async () => {
    setFeedback(null);
    const result = await saveAndPublish();
    if (!result) {
      setFeedback({ intent: "error", message: "Die Änderungen konnten nicht gespeichert werden." });
      return;
    }
    setFeedback(
      result.success
        ? { intent: "success", message: "Änderungen gespeichert und veröffentlicht." }
        : { intent: "error", message: result.errors.join("; ") || "Einige Änderungen konnten nicht gespeichert werden." },
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      <Button
        appearance="primary"
        icon={isSaving ? <Spinner size="tiny" /> : <ArrowSyncCircleRegular />}
        disabled={!selection || !isDirty || isSaving}
        onClick={() => void handleClick()}
      >
        Speichern &amp; Veröffentlichen
      </Button>
      {feedback && (
        <MessageBar intent={feedback.intent}>
          <MessageBarBody>{feedback.message}</MessageBarBody>
        </MessageBar>
      )}
    </div>
  );
}
