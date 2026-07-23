# Dataverse Translator

A tool for the [Power Platform ToolBox (PPTB)](https://powerplatformtoolbox.com) to translate table
metadata, columns, choice (option set) values, view and form names, and form tab/section/field labels in
Dynamics 365 Customer Engagement / Dataverse.

> For the design rationale and the non-obvious Dataverse/PPTB gotchas (how form labels and names are
> loaded via language impersonation, the metadata vs. form-XML split, the `MergeLabels` pitfall, etc.),
> see [ARCHITECTURE.md](ARCHITECTURE.md).

## Architecture

PPTB tools are plain web apps (React + TypeScript + Vite) that the PPTB host (Electron) loads in a
sandboxed iframe. The host exposes two global APIs:

- `window.toolboxAPI` – the active Dataverse connection (`connections.getActiveConnection()`), platform
  events and the current UI theme. **Connection management is entirely handled by PPTB** – this tool has
  no connection UI.
- `window.dataverseAPI` – CRUD, metadata, choice values, custom actions/functions and publishing against
  the active connection.

The whole tool lives in a single project: `src/DataverseTranslator` (no separate backend).

```
src/DataverseTranslator/
  package.json                 PPTB manifest (name, displayName, author, icon, features, configurations)
  vite.config.ts               IIFE build + HTML tweak for PPTB
  src/
    services/
      dataverseService.ts        Bundles the window.dataverseAPI calls (languages, tables, choices,
                                  loading/saving/publishing translations)
      formTranslationService.ts  Reads/writes form & view names and form labels via language impersonation
      formXmlLabelService.ts     Parses/updates tab/section/field labels in the form XML (DOMParser)
      labelHelper.ts             Reads/builds multi-language label objects
      lcidLanguageNames.ts       Maps LCIDs to human-readable language names
    hooks/
      useConnection.ts           Reads the active PPTB connection, reacts to connection events
      useThemeMode.ts            Resolves the light/dark theme from the PPTB host
    context/TranslationContext.tsx  Selection (table/choice), target language, unsaved edits
    toaster.ts                   Shared toaster id used for save feedback
    components/                  Fluent UI React v9 UI (explorer tree, language selector, context header
                                  with progress, tabbed translation grids, save & publish action)
```

The UI follows the PPTB host's **light/dark theme** and is styled with Fluent UI tokens throughout.

## How form translations work (important)

Table metadata, column and choice-value translations come from the Dataverse **metadata**, whose
`LocalizedLabels` contain every installed language at once – simple and fast.

Form and view **names** (`systemform.name`, `savedquery.name`) and form tab/section/field **labels** are
different. `systemform.formxml` only ever returns the labels resolved to the **calling user's UI
language**, those `name` fields are localized per user language as well, and `RetrieveLocLabels`
explicitly does not support form elements. So there is no API that returns all languages at once.

This tool uses the same technique as XrmToolBox's *Easy Translator*: it temporarily switches the
connected user's language (`usersettings`), re-reads everything for the base and target language, and
merges the result. Writing works the same way. Consequences to be aware of:

- The connected user's UI language is **temporarily changed** during such a load/save and restored
  afterwards. Avoid running the tool while actively working in the same Dynamics session in another tab.
- There is a short delay (~2s per language) after each switch, so loading/saving these is noticeably
  slower than columns/choices. Names and form labels are read in a *single* impersonation pass, so the
  names cost no extra language switches.
- Table metadata, columns and choice values do **not** use impersonation – they stay on the fast
  metadata path.

## Local development

```bash
cd src/DataverseTranslator
npm install
npm run lint       # eslint
npm run build      # tsc (type-check) + vite build → dist/
```

To test in the real Power Platform ToolBox: enable debug mode in the PPTB settings and load the project
directory (the one containing `package.json`) via the debug menu.

> When loaded this way PPTB shows the publisher as "Locally Developed Tool" – that is PPTB's label for
> debug-loaded tools, not a manifest value. The `author` from `package.json` is shown when the tool is
> installed via npm.

## Usage

1. Select a Dataverse connection in PPTB.
2. The target language (top right) defaults to **your Dynamics UI language**. Every installed language is
   offered, **including the organization's base language** (marked "(base language)") – picking it edits
   the base-language labels directly. The header shows the direction *base → target*.
3. Select a table (or a global choice) on the left. The **All / Editable** pill filters out managed
   (read-only) items; managed items are muted and carry a lock icon.
4. Work through the tabs — **Meta Data** (display name, plural name, description), **Columns**,
   **Options** (choice values, grouped per option set), **Views** (view names), **Forms** (form names),
   and **Tabs** / **Sections** / **Form fields** (grouped per form). Edit the "Selected Language" column.
   Per grid you can filter to *Only open* / *Only changed* rows, and copy the base-language value over
   with the copy button.
5. Click **Save & Publish** (top right). The badge next to it counts unsaved edits; the result is
   reported as a toast.

## Previous implementations

Earlier iterations existed as a separate ASP.NET Core API + React app, and a spike that tried
`ExportTranslation`/`ImportTranslation` for forms. The former was dropped in favour of the PPTB
integration; the latter was dropped because `ExportTranslation` does not expose out-of-the-box form tab
labels either. See the git history for details.
