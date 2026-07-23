# Dataverse Translator – Architecture & design notes

This document captures the architecture, the translation load/save mechanics, and the hard-won
decisions/gotchas behind them. Much of this ("why it works this way") is not obvious from the code
alone, so it is kept here for anyone continuing or contributing to the project.

## What this is

A tool for the **Power Platform ToolBox (PPTB)** that translates Dynamics 365 CE / Dataverse
metadata: table & column display names, form/view names, form tab/section/field labels, and choice (option set) values
(label + description) and option-set display names.

- **Stack:** React 18 + TypeScript + Vite. UI: Fluent UI React v9.
- **Single project:** `src/DataverseTranslator` (no backend). Earlier iterations (ASP.NET Core API +
  React; an `ExportTranslation` spike) were dropped — see git history / README "Previous implementations".
- **PPTB host provides** two globals: `window.toolboxAPI` (active connection, events) and
  `window.dataverseAPI` (CRUD, metadata, options, `execute`, publish). Types from `@pptb/types`.
- Connection is **managed entirely by PPTB** — no connection UI; the tool uses a single connection
  (multi-connection is not enabled). See `src/hooks/useConnection.ts`.
- **Theme** follows the PPTB host (light/dark) via `src/hooks/useThemeMode.ts`; UI is styled with Griffel
  (`makeStyles`/`tokens`), no hardcoded colors. See the theming gotcha below.

## Architecture (hybrid)

Two data paths, deliberately kept separate:

1. **Metadata path (fast)** — table metadata (display/plural name, description), columns, local & global
   option set values, option-set display name. Metadata `LocalizedLabels` contain **all installed languages
   at once**, so these load in the connection's current language with no side effects.
2. **Impersonation path** — form/view *names* and form tab/section/field labels. `systemform.formxml` only
   ever returns labels in the **caller's UI language**, `savedquery`/`systemform` `name` are localized per
   user language, and `RetrieveLocLabels` excludes form elements. So there is no API returning all languages
   of these at once — the tool switches the connected user's language to read/write each one.

Key files:
- `src/services/dataverseService.ts` — orchestrates metadata load/save + publish.
- `src/services/formTranslationService.ts` — the language-impersonation load/save for form/view **names**
  and form tab/section/field **labels** (`loadImpersonatedTranslations` / `saveFormLabels` / `saveRecordNames`).
- `src/services/formXmlLabelService.ts` — parse/apply tab/section/cell labels in formxml (DOMParser).
- `src/services/labelHelper.ts` — read/build `Label` objects (`getText`, `getDefaultText`,
  `createSingleLanguageLabel`, `setLocalizedLabel`).
- `src/services/lcidLanguageNames.ts` — LCID → human-readable language name (`describeLanguage`).
- `src/context/TranslationContext.tsx` — selection, target language, dirty edits, `dirtyCount`, save
  orchestration, `isReadOnly`.
- `src/hooks/useThemeMode.ts` — resolves the light/dark theme; `src/toaster.ts` — shared toaster id.
- `src/components/TableExplorer/ExplorerTree.tsx` — left nav (tables + global options), search, segmented
  All/Editable filter, selection highlight, managed-item lock.
- `src/components/TranslationGrid/*` — tabs (`TranslationTabs`), context header + progress, per-tab counts,
  grid filter bar, the generic/option-set/name grids, form + option-set grouping, and shared row-status/counts.

## Loading translations

- **Languages:** `execute({operationName:"RetrieveAvailableLanguages", operationType:"function"})` →
  `LocaleIds`. Base language from `queryData("organizations?$select=languagecode")`, flagged `isDefault`.
  (`getLanguages` / `getBaseLanguageCode`, base LCID cached per connection.) All installed languages are
  offered in the selector, **including the base language** (marked "(base language)"); picking it edits the
  base-language labels directly. Load/save already handle `targetLcid === baseLcid` (the form-label pass
  loads a single language, the metadata writes go to the selected LCID with `MergeLabels`).
- **Default target language:** the `LanguageSelector` defaults to the connected user's Dynamics UI language
  (`getUserUiLanguageCode` → user's `uilanguageid`, cached per connection); it falls back to the first
  language only if the UI language is not installed.
- **Tables:** `getAllEntitiesMetadata(["LogicalName","DisplayName","IsCustomEntity","IsCustomizable"])`.
  Returns ALL tables now; the "Editable/All" toggle filters `isCustomizable` client-side (default editable).
  Tree display names use the user's UI language (`displayLabel` → UI language, else base, else logical name).
- **Global option sets:** `queryData("GlobalOptionSetDefinitions?$select=Name,DisplayName,IsCustomizable")`.
  Tree display names likewise resolved via `displayLabel` (UI language first).
- **Table translation set** (`getTableTranslations`):
  - Table metadata: `getEntityMetadata(entity, true, ["LogicalName","DisplayName","DisplayCollectionName","Description"])`
    → `DisplayName` (display name), `DisplayCollectionName` (plural name) and `Description`, each base + target.
    Shown in the "Meta Data" tab (`TableMetadataPanel`).
  - Columns: `getEntityRelatedMetadata(entity,"Attributes",["LogicalName","AttributeType","AttributeOf","DisplayName"])`,
    filter out `AttributeOf` (child attrs). base = `getDefaultText`, target = `getText`.
  - Local option sets: 4 bulk queries, one per attribute cast
    `EntityDefinitions(LogicalName='x')/Attributes/Microsoft.Dynamics.CRM.{Picklist|MultiSelectPicklist|State|Status}AttributeMetadata?$select=LogicalName&$expand=OptionSet`.
    Each option carries `Label` and `Description`; the expanded `OptionSet` also carries `Name` + `DisplayName`.
    In the "Options" tab these are **grouped by option set** (`OptionSetValueGroups`, collapsible), headed by
    the set's display name in the selected language + technical `Name` in parentheses. The display name
    falls back to the owning column's display name (local sets often have no `DisplayName` of their own).
  - Form/view names + form labels: via `formTranslationService.loadImpersonatedTranslations` (impersonation, below).
- **Global option set** (`getGlobalOptionSetTranslations`): `queryData("GlobalOptionSetDefinitions(Name='x')")`
  → display name (header, read-only shown) + options (value, label base/target, description base/target).
  NOTE: single-record OData paths return the object directly (not `{value:[]}`) — cast accordingly.

### Impersonation load — form/view names + form labels (the important part)

`formTranslationService.loadImpersonatedTranslations(entity, baseLcid, targetLcid)`:
1. Read current user's language settings.
2. For each of [baseLcid, targetLcid]: **switch the connected user's language**, wait ~2s, then in that one
   pass read: the forms' formxml (extract tab/section/cell labels, merge by `formId:objectId`), each form's
   `systemform.name`, and each view's `savedquery.name` (both localized to the impersonated language).
3. **Restore** the original user language.
Everything impersonation-only is read in this single loop, so adding the names costs no extra language
switches. Buckets:
- **Views** / **Forms** tabs → view/form *names* (`NameTranslationItemDto`, `NameTranslationGrid`; first
  column shows the view/form type).
- Tabs → "Tabs", sections → "Sections", cells with a label override → "Form fields"; these three are
  **grouped by form** in the UI (`FormLabelGroups`, keyed by `formId`), since a table can have several forms.
  Each form is a **collapsible** accordion section (all expanded by default); the heading shows the
  localized form name with the base/system name in parentheses (`localized (system)`).

This is the XrmToolBox **Easy Translator** technique
([MscrmTools/MsCrmTools.Translator], `AppCode/FormTranslation.cs`). It is slower and temporarily changes
the connected user's UI language — the loading spinner warns about this.

## Saving translations

`saveTableTranslations` / `saveGlobalOptionSetTranslations` collect per-item errors (don't abort), then
publish only if there were no errors.

- **`MergeLabels: true` is NOT enough on retrieve-modify-PUT metadata paths.** Replacing a whole
  `DisplayName`/`Description` label with a single-language label (`createSingleLanguageLabel`) and PUTting it
  wipes the other languages — including the base language — even with `MergeLabels: true`. Always merge the
  edit into the retrieved label instead: `setLocalizedLabel(existingLabel, lcid, text)` keeps every other
  language's `LocalizedLabels` entry and only replaces the selected LCID. Used for columns, table metadata
  and the global option-set display name.
- **Table metadata:** retrieve-modify-PUT — `getEntityMetadata(entity, true)` (full def), for each edited
  field set `def[prop] = setLocalizedLabel(def[prop], lcid, text)`,
  `updateEntityDefinition(entity, def, {mergeLabels:true})`. (`UpdateEntity` PUT needs the full def.)
- **Columns:** retrieve full attribute metadata, set `DisplayName = setLocalizedLabel(def.DisplayName, lcid, text)`,
  `updateAttribute(entity, logicalName, def, {mergeLabels:true})` (PUT semantics need full def).
- **Option values (local & global):** `updateOptionValue({ OptionSetName | EntityLogicalName+AttributeLogicalName,
  Value, Label?, Description?, MergeLabels:true })`. Only edited fields (label and/or description) are sent.
  `UpdateOptionValue` supports **both** `Label` and `Description`.
- **Global option-set display name:** retrieve-modify-PUT — `queryData(GlobalOptionSetDefinitions(Name))`,
  delete `@odata.context`/`@odata.etag`, set `DisplayName = setLocalizedLabel(def.DisplayName, lcid, text)`,
  `updateGlobalOptionSet(name, def, {mergeLabels:true})`.
  (`UpdateOptionSet` ignores the Options; only the set's own props change.)
- **Form labels:** `formTranslationService.saveFormLabels` — impersonate the **base** language, retrieve
  each affected form's formxml, `applyLabel(formxml, objectId, targetLcid, text)` on changed elements,
  `update("systemform", formId, {formxml})`, restore language. (Impersonating base keeps unchanged
  elements' base labels; only changed elements gain a target-language override.)
- **Form/view names:** `formTranslationService.saveRecordNames` — `systemform.name`/`savedquery.name` are
  localized per user language, so impersonate the **target** language once, `update(entitySet, recordId,
  {name})` for each changed record, restore. Writing under the target language sets only that language's
  name variant and keeps the base name. `entitySet` here is the **logical** name (`"systemform"`,
  `"savedquery"`): PPTB's `update` pluralizes it (`→ systemforms` / `savedqueries`). Passing the already-
  plural set name double-pluralizes (`savedqueries → savedquerieses`, HTTP 404).
- **Publish:** `publishCustomizations(entityLogicalName)` for tables; for option sets a `PublishXml`
  action `<importexportxml><optionsets><optionset>{name}</optionset></optionsets></importexportxml>`.

## Editable vs read-only

- Tables and option sets carry `isCustomizable` (from `IsCustomizable.Value`). It flows into the
  `TranslationSelection`. `isReadOnly = selection !== null && !selection.isCustomizable`.
- When read-only: all inputs `readOnly`, Save&Publish disabled, a warning MessageBar is shown.
- Left nav: segmented "All / Editable" filter per group (`EditableFilter`, a two-option pill in the heading
  `aside` slot); under "All", non-customizable items are shown with muted text + a small lock icon
  (`LockClosedRegular`), via Fluent tokens so they read in both light and dark. Search matches display +
  technical name.

## Key gotchas / decisions (hard-won)

- **`ExportTranslation` does NOT contain OOB form tab/section labels** (diff-only export). Neither does
  formxml (base language only) nor `RetrieveLocLabels` (excludes form elements). → language impersonation.
  (The `ExportTranslation` spike is fully removed.)
- **PPTB `execute` and collection-bound actions:** unbound actions post to root; a collection-bound action
  like `ExportTranslation` (bound to `solutions`) needs `entityName:"solution"` **without** `entityId`.
  (Learned during the spike; not used in the final code.)
- **`usersettings` pluralization bug in PPTB:** CRUD helpers pluralize to the invalid `usersettingses`.
  Use the real entity set name **`usersettingscollection`** for both `queryData` read and `update` write
  (pass it as the first arg to `dataverseAPI.update`). Verified working live.
- **`systemform.objecttypecode`:** a **string** (logical name) in OData Web API but an **int** in FetchXML.
  Filter forms with a single OData `eq` on the string; filter form `type` (Main=2, QuickView=6, QuickCreate=7)
  client-side.
- **Metadata gives all languages; forms give one.** This asymmetry is the core reason for the hybrid design.
- **Empty target cell is normal** for not-yet-translated items (esp. custom form labels).
- **Theme:** `App.tsx` picks `webLightTheme`/`webDarkTheme` from `useThemeMode`, which reads the PPTB host
  theme (`toolboxAPI.utils.getCurrentTheme`, feature-detected so `minAPI` stays put; re-read on window
  `focus` since PPTB emits no theme-change event) and falls back to `matchMedia`. Style with Griffel
  (`makeStyles`/`tokens`) — never hardcode colors; they must read in both themes. Toasts use a single
  `Toaster` mounted at the app root inside the FluentProvider so the portal stays inside the iframe.
- **UI counts/progress/filters are read-only** derivations from the loaded `translationSet` and the dirty
  maps (`translationCounts`, `dirtyCount`, the grid `FilterBar`). They must never trigger network calls.

## Manifest & distribution (`package.json`)

The tool's `package.json` **is** the PPTB manifest.

- **`main` and `icon` resolve relative to `dist/`** — `main: "index.html"` → `dist/index.html`,
  `icon: "icons/tool.svg"` → `dist/icons/tool.svg`. The project-root `index.html` is only the Vite dev
  template (it loads `/src/main.tsx`) and must never be treated as the shipped entry point.
- `author` ("Alexander Schunk, SCHUNK-bsc") is what PPTB shows as the publisher **on npm installs**. For a
  tool loaded from a debug folder PPTB always shows "Locally Developed Tool" — that is PPTB behaviour, not
  a manifest value, and is expected.
- `features.multiConnection` is **required** as soon as a `features` object exists (`"none"` here, the tool
  is single-connection). Keep `minAPI` at `1.2.0` — use feature detection for newer host APIs (as
  `useThemeMode` does) instead of raising it.
- Validate with `node node_modules/@pptb/types/bin/pptb-validate.js` (URL reachability checks are on by
  default; `--skip-url-checks` to skip them). Rules live in `node_modules/@pptb/types/lib/validate.js`.
- `configurations.repository` and `configurations.readmeUrl` point at the public GitHub repo
  (`github.com/schunk2612/DataverseTranslator`, README via `raw.githubusercontent.com/.../main/README.md`).
  The validator does a real anonymous HEAD on both, so the repo must stay **public** and the README must
  stay at the repo root on `main`. `readmeUrl` must never be a `github.com` URL — the validator rejects
  that domain outright.
- A `LICENSE` file (MIT) sits at the repo root, matching the `license` field.

Handing the tool to a tester/customer:
- **Debug folder (verified):** a folder containing only `package.json` + `dist/` is enough. Enable debug
  mode in the PPTB settings and load that folder. Build it with `npm ci && npm run build`.
- **npm:** `files: ["dist"]`, so `npm pack` ships `package.json` + `dist/` (~195 kB). Nothing has been
  published to a feed yet, which is why the package could still be renamed freely.

## Contributing / workflow

- Branches: `main` and `dev`, both protected by a min-1-reviewer PR policy (votes reset on push).
- Flow: create a feature branch → open a PR against **`dev`**.
- Verify every change before pushing: `cd src/DataverseTranslator && npm run lint && npm run build`
  (`tsc` runs as part of `build`).

## Open items / future optimizations

- Form load/save latency (~2s per language switch). Could reduce delay or parallelize reads per language.
- Async progress indicator during save (language switch + publish can take a few seconds).
- Bundle >500 kB warning (~674 kB after the UI redesign added dark theme, toasts, progress/badges/filters).
  IIFE build with `inlineDynamicImports` prevents route splitting; revisit if size becomes a problem.
- Consider persisting the "Editable/All" toggle, the remembered target language and the grid filter mode.
- **Store submission (in progress).** Process: `npm run build` + `npm run validate` clean →
  `npm publish --access public` → submit at powerplatformtoolbox.com/submit-tool (login required; the
  form asks for npm package name, display name, description, GitHub repo URL and tags) → automated
  validation → manual review by the PPTB team. Remaining step: push the history to the public GitHub
  repo so `readmeUrl` resolves, then re-run the validator.
