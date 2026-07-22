import {
  Badge,
  Button,
  Spinner,
  Toast,
  ToastBody,
  ToastTitle,
  Tooltip,
  makeStyles,
  tokens,
  useToastController,
} from "@fluentui/react-components";
import { ArrowResetRegular, ArrowSyncCircleRegular } from "@fluentui/react-icons";
import { useTranslation } from "../../context/TranslationContext";
import { APP_TOASTER_ID } from "../../toaster";

const useStyles = makeStyles({
  root: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
  },
});

/**
 * Save-and-publish action group for the top bar: a live count of unsaved edits, a discard action and the
 * primary Save & Publish button. Success/failure is reported via a toast. The button is disabled when
 * nothing is selected, there are no unsaved edits, a save is in flight, or the selection is read-only.
 */
export function SaveAndPublishButton() {
  const styles = useStyles();
  const { selection, isDirty, dirtyCount, isSaving, isReadOnly, discardChanges, saveAndPublish } = useTranslation();
  const { dispatchToast } = useToastController(APP_TOASTER_ID);

  const handleClick = async () => {
    const result = await saveAndPublish();
    // Errors stay on screen far longer than the default so a real failure cannot be missed (the old UI
    // showed a persistent MessageBar); success auto-dismisses quickly.
    if (!result) {
      dispatchToast(
        <Toast>
          <ToastTitle>Save failed</ToastTitle>
          <ToastBody>The changes could not be saved.</ToastBody>
        </Toast>,
        { intent: "error", timeout: 20000 },
      );
      return;
    }
    if (result.success) {
      dispatchToast(
        <Toast>
          <ToastTitle>Changes saved and published</ToastTitle>
        </Toast>,
        { intent: "success" },
      );
    } else {
      dispatchToast(
        <Toast>
          <ToastTitle>Some changes could not be saved</ToastTitle>
          <ToastBody>{result.errors.join("; ")}</ToastBody>
        </Toast>,
        { intent: "error", timeout: 20000 },
      );
    }
  };

  return (
    <div className={styles.root}>
      {dirtyCount > 0 && (
        <Badge appearance="tint" color="informative" size="large">
          {dirtyCount} unsaved
        </Badge>
      )}
      {dirtyCount > 0 && (
        <Tooltip content="Discard unsaved changes" relationship="label">
          <Button
            appearance="subtle"
            icon={<ArrowResetRegular />}
            disabled={isSaving}
            onClick={discardChanges}
            aria-label="Discard unsaved changes"
          />
        </Tooltip>
      )}
      <Button
        appearance="primary"
        icon={isSaving ? <Spinner size="tiny" /> : <ArrowSyncCircleRegular />}
        disabled={!selection || !isDirty || isSaving || isReadOnly}
        onClick={() => void handleClick()}
      >
        Save &amp; Publish
      </Button>
    </div>
  );
}
