# D365 Translation

A tool for the [Power Platform ToolBox (PPTB)](https://powerplatformtoolbox.com) to translate tables,
columns, forms (tabs), sections, form fields and choice (option set) values in Dynamics 365 Customer
Engagement / Dataverse.

> For the design rationale and the non-obvious Dataverse/PPTB gotchas (how form labels are loaded via
> language impersonation, the metadata vs. form-XML split, etc.), see [ARCHITECTURE.md](ARCHITECTURE.md).

## Architecture

PPTB tools are plain web apps (React + TypeScript + Vite) that the PPTB host (Electron) loads in a
sandboxed iframe. The host exposes two global APIs:

- `window.toolboxAPI` – the active Dataverse connection (`connections.getActiveConnection()`) and
  platform events. **Connection management is entirely handled by PPTB** – this tool has no connection UI.
- `window.dataverseAPI` – CRUD, metadata, choice values, custom actions/functions and publishing against
  the active connection.

The whole tool lives in a single project: `src/D365TranslationTool` (no separate backend).

```
src/D365TranslationTool/
  package.json                 PPTB manifest (name, displayName, icon, features.minAPI, ...)
  vite.config.ts               IIFE build + HTML tweak for PPTB
  src/
    services/
      dataverseService.ts        Bundles the window.dataverseAPI calls (languages, tables, choices,
                                  loading/saving/publishing translations)
      formTranslationService.ts  Reads/writes form labels via language impersonation (see below)
      formXmlLabelService.ts     Parses/updates tab/section/field labels in the form XML (DOMParser)
      labelHelper.ts             Reads/creates multi-language label objects
      lcidLanguageNames.ts       Maps LCIDs to human-readable language names
    hooks/useConnection.ts       Reads the active PPTB connection, reacts to connection events
    context/TranslationContext.tsx  Selection (table/choice), target language, unsaved edits
    components/                  Fluent UI React v9 UI (explorer tree, language selector,
                                  translation grid with tabs, save-and-publish button)
```

## How form translations work (important)

Column and choice-value translations come from the Dataverse **metadata**, whose `LocalizedLabels`
contain every installed language at once – simple and fast.

Form tab/section/field labels are different. `systemform.formxml` only ever returns the labels resolved
to the **calling user's UI language**, and `RetrieveLocLabels` explicitly does not support form elements.
So there is no API that returns all languages of a form label at once.

This tool uses the same technique as XrmToolBox's *Easy Translator*: it temporarily switches the
connected user's language (`usersettings`), re-reads the `formxml` for the base and target language, and
merges the result. Writing works the same way. Consequences to be aware of:

- The connected user's UI language is **temporarily changed** during a form load/save and restored
  afterwards. Avoid running the tool while actively working in the same Dynamics session in another tab.
- There is a short delay (~2s per language) after each switch, so loading/saving forms is noticeably
  slower than columns/choices.
- Columns and choice values do **not** use impersonation – they stay on the fast metadata path.

## Local development

```bash
cd src/D365TranslationTool
npm install
npm run build      # tsc (type-check) + vite build → dist/
```

To test in the real Power Platform ToolBox: enable debug mode in the PPTB settings and load the project
directory (the one containing `package.json`) via the debug menu.

## Usage

1. Select a Dataverse connection in PPTB.
2. Pick a target language (top right). Only installed languages are offered; the base language is
   excluded as a target.
3. Select a table (or a global choice) on the left.
4. Edit the "Name Selected Language" column across the tabs (Columns / Forms / Sections / Form fields /
   Choice values).
5. Click **Save & Publish**.

## Previous implementations

Earlier iterations existed as a separate ASP.NET Core API + React app, and a spike that tried
`ExportTranslation`/`ImportTranslation` for forms. The former was dropped in favour of the PPTB
integration; the latter was dropped because `ExportTranslation` does not expose out-of-the-box form tab
labels either. See the git history for details.
