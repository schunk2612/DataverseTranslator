import { Input, ToggleButton, makeStyles, tokens } from "@fluentui/react-components";
import { SearchRegular } from "@fluentui/react-icons";

/** Which rows of the active category are shown. */
export type FilterMode = "all" | "open" | "changed";

const useStyles = makeStyles({
  root: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalM,
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalL}`,
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  group: {
    display: "inline-flex",
  },
  first: {
    borderTopRightRadius: 0,
    borderBottomRightRadius: 0,
  },
  middle: {
    borderRadius: 0,
    marginLeft: `calc(-1 * ${tokens.strokeWidthThin})`,
  },
  last: {
    borderTopLeftRadius: 0,
    borderBottomLeftRadius: 0,
    marginLeft: `calc(-1 * ${tokens.strokeWidthThin})`,
  },
  search: {
    marginLeft: "auto",
    minWidth: "220px",
  },
});

const MODES: { value: FilterMode; label: string }[] = [
  { value: "all", label: "All" },
  { value: "open", label: "Only open" },
  { value: "changed", label: "Only changed" },
];

/**
 * Toolbar over a grid: a segmented "All / Only open / Only changed" toggle and a text filter for the
 * current category. Purely client-side — it filters the already-loaded rows, holding no data state.
 */
export function FilterBar({
  mode,
  onModeChange,
  text,
  onTextChange,
}: {
  mode: FilterMode;
  onModeChange: (mode: FilterMode) => void;
  text: string;
  onTextChange: (text: string) => void;
}) {
  const styles = useStyles();
  return (
    <div className={styles.root}>
      <div className={styles.group} role="group" aria-label="Filter rows">
        {MODES.map((item, index) => (
          <ToggleButton
            key={item.value}
            size="small"
            checked={mode === item.value}
            onClick={() => onModeChange(item.value)}
            className={index === 0 ? styles.first : index === MODES.length - 1 ? styles.last : styles.middle}
          >
            {item.label}
          </ToggleButton>
        ))}
      </div>
      <Input
        className={styles.search}
        size="small"
        placeholder="Filter in this category..."
        value={text}
        onChange={(_, data) => onTextChange(data.value)}
        contentBefore={<SearchRegular />}
      />
    </div>
  );
}
