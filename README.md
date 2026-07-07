# D365 Translation

Ein Tool für die [Power Platform ToolBox (PPTB)](https://powerplatformtoolbox.com) zur Übersetzung von
Tabellen, Spalten, Formularen (Tabs), Sektionen, Formularspalten und Optionswerten in Dynamics 365
Customer Engagement / Dataverse.

## Architektur

PPTB-Tools sind reine Web-Apps (React + TypeScript + Vite), die der PPTB-Host (Electron) in einer
sandboxed iframe lädt. Der Host stellt zwei globale APIs bereit:

- `window.toolboxAPI` – u. a. die aktive Dataverse-Verbindung (`connections.getActiveConnection()`) und
  Plattform-Events (`connection:created`/`connection:updated`/`connection:deleted`). **Die
  Verbindungsverwaltung liegt komplett bei PPTB** – dieses Tool hat keine eigene Connection-UI.
- `window.dataverseAPI` – CRUD, Metadaten, Optionswerte, benutzerdefinierte Aktionen/Functions und
  Veröffentlichung gegen die aktive Verbindung.

Das gesamte Tool liegt daher in einem einzigen Projekt: `src/D365TranslationTool` (kein separates
Backend).

```
src/D365TranslationTool/
  package.json          PPTB-Manifest (name, displayName, icon, features.minAPI, ...)
  vite.config.ts         IIFE-Build + HTML-Anpassung für PPTB (siehe unten)
  src/
    services/
      dataverseService.ts     Bündelt alle window.dataverseAPI-Aufrufe (Sprachen, Tabellen,
                               Optionsets, Laden/Speichern/Veröffentlichen von Übersetzungen)
      formXmlLabelService.ts  Parst/aktualisiert Tab-/Sektions-/Feld-Labels im FormXml (DOMParser)
      labelHelper.ts          Liest/erzeugt mehrsprachige Label-Objekte
    hooks/useConnection.ts    Liest die aktive PPTB-Verbindung, reagiert auf Verbindungs-Events
    context/TranslationContext.tsx  Auswahl (Tabelle/Optionset), Zielsprache, ungespeicherte Änderungen
    components/               Fluent UI React v9 Oberfläche (Explorer-Baum, Sprachauswahl,
                               Übersetzungsraster mit 5 Tabs, Speichern-&-Veröffentlichen-Button)
```

## Lokale Entwicklung

```bash
cd src/D365TranslationTool
npm install
npm run build      # tsc (Typprüfung) + vite build → dist/
```

Zum Testen in der echten Power Platform ToolBox: Debug-Modus in den PPTB-Einstellungen aktivieren und
das Projektverzeichnis (mit `package.json`) über das Debug-Menü laden.

## Bekannte Einschränkungen / offene Verifikationspunkte

Folgende Details wurden anhand der offiziellen `@pptb/types`-Typdefinitionen (Version 1.2.3) umgesetzt,
sollten aber gegen eine echte Dataverse-Umgebung verifiziert werden, da sich Web-API-Details je nach
Umgebung/Version leicht unterscheiden können:

- Exaktes Antwortformat von `RetrieveAvailableLanguages`.
- Verhalten von `queryData("GlobalOptionSetDefinitions(Name='...')")` bei Einzeldatensatz-Abfragen
  (die generische Rückgabeform lautet `{ value: [...] }`, bei einzelnen Objektpfaden liefert der Host
  vermutlich das Objekt direkt zurück – der Code behandelt dies defensiv).
- Ob `dataverseAPI.publishCustomizations(tableLogicalName)` referenzierte globale Optionsets automatisch
  mitveröffentlicht, oder der separate `PublishXml`-Action-Aufruf für Optionsets tatsächlich nötig ist.
- FormXml-Schema für Tab-/Sektions-/Feld-Labels (siehe Kommentar in `formXmlLabelService.ts`).

## Frühere Implementierung

Eine erste Version als separate ASP.NET Core API + React-Anwendung existierte kurzzeitig (siehe
Git-Historie), wurde aber zugunsten der PPTB-Integration verworfen, da PPTB die Verbindungsverwaltung
bereits zentral löst und eine reine Web-App ohne eigenes Backend ermöglicht.
