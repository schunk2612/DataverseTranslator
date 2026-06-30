# D365 Translation

Webanwendung zur Übersetzung von Tabellen, Spalten, Formularen (Tabs), Sektionen, Formularspalten und
Optionswerten in Dynamics 365 Customer Engagement / Dataverse.

## Architektur

- **Backend:** `src/Server/D365Translation.Api` – ASP.NET Core Web API (.NET 8), nutzt
  `Microsoft.PowerPlatform.Dataverse.Client` für den Dataverse-Zugriff. Die Anwendung ist zustandslos;
  aktive Dataverse-Verbindungen werden ausschließlich in einem In-Memory-Cache pro Prozess gehalten
  (siehe `Services/DataverseSessionStore.cs`) und gehen bei einem Neustart verloren.
- **Frontend:** `src/Client` – React 19 + TypeScript (Vite), UI-Komponenten aus Fluent UI React v9.

## Verbindungsmodi

1. **Aktueller User** – interaktiver Microsoft-Login (OAuth Authorization-Code-Flow gegen Entra ID).
   Erfordert eine Entra-ID-App-Registrierung mit delegierter Dataverse-Berechtigung
   (`user_impersonation`), siehe Abschnitt "Voraussetzungen" unten.
2. **Application User** – Server-zu-Server-Authentifizierung über eine App-Registrierung
   (ClientId/ClientSecret/TenantId).
3. **Connection String** – ein vollständiger Dataverse-Connection-String.

Verbindungsprofile werden nicht gespeichert; Zugangsdaten werden bei jeder Verbindung neu eingegeben.

## Voraussetzungen

- .NET 8 SDK
- Node.js 20+ und npm
- Für den Modus "Aktueller User": eine Entra-ID-App-Registrierung mit
  - Redirect-URI `http://localhost:5230/api/auth/callback` (Web-Plattform)
  - API-Berechtigung `user_impersonation` für Dynamics CRM / die Dataverse-Umgebung
  - Einem Client-Secret

## Konfiguration (Backend)

In `src/Server/D365Translation.Api/appsettings.Development.json` (lokal, nicht eingecheckt) oder per
Umgebungsvariablen setzen:

```json
{
  "EntraId": {
    "ClientId": "<App-Registration-ClientId>",
    "TenantId": "<Tenant-ID>",
    "ClientSecret": "<Client-Secret>",
    "RedirectUri": "http://localhost:5230/api/auth/callback"
  },
  "Frontend": {
    "BaseUrl": "http://localhost:5173"
  }
}
```

## Lokale Entwicklung

Backend (Port 5230):

```bash
cd src/Server/D365Translation.Api
dotnet run
```

Frontend (Port 5173):

```bash
cd src/Client
npm install
npm run dev
```

Das Frontend erwartet das Backend standardmäßig unter `http://localhost:5230`
(überschreibbar via `VITE_API_BASE_URL`).

## Build

```bash
# Backend
cd src/Server/D365Translation.Api
dotnet build

# Frontend
cd src/Client
npm run build
```

## Bekannte Einschränkungen

- FormXml-Labels (Formulare/Sektionen/Formularspalten) werden direkt aus dem `formxml`-Feld der
  `systemform`-Tabelle geparst. Das genaue Schema kann je nach Formulartyp und Dataverse-Version leicht
  abweichen; der Parser überspringt unbekannte/fehlende Label-Knoten defensiv, statt einen Fehler zu
  werfen (siehe `Services/FormXmlLabelService.cs`).
- Es gibt keine Persistenz von Verbindungsprofilen und keine Anmeldung an der Anwendung selbst – beides
  ist für eine spätere Ausbaustufe vorgesehen.
