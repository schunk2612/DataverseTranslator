import type { ConnectRequest, ConnectResponse } from "../types/connection";
import type { LanguageDto, OptionSetListItemDto, TableListItemDto } from "../types/metadata";
import type { SaveTranslationsRequest, SaveTranslationsResultDto, TranslationSetDto } from "../types/translation";

/** Base URL of the backend API, configurable via the VITE_API_BASE_URL environment variable. */
const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5230";

/** Name of the HTTP header carrying the active session id. */
const SESSION_HEADER_NAME = "X-Session-Id";

/** Error thrown when an API request fails, carrying the server-provided message when available. */
export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/**
 * Performs a JSON HTTP request against the backend API, attaching the session id header when present
 * and translating non-2xx responses into an {@link ApiError}.
 */
async function request<TResponse>(
  path: string,
  options: { method?: string; body?: unknown; sessionId?: string | null } = {},
): Promise<TResponse> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (options.sessionId) {
    headers[SESSION_HEADER_NAME] = options.sessionId;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (!response.ok) {
    const errorBody = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new ApiError(errorBody?.message ?? response.statusText, response.status);
  }

  if (response.status === 204) {
    return undefined as TResponse;
  }

  return (await response.json()) as TResponse;
}

/** Typed client for the D365 Translation backend API. */
export const dataverseApiClient = {
  /** Establishes an "Application User" or "Connection String" connection. */
  connect: (body: ConnectRequest) => request<ConnectResponse>("/api/connection/connect", { method: "POST", body }),

  /** Closes the connection identified by the given session id. */
  disconnect: (sessionId: string) => request<void>("/api/connection/disconnect", { method: "POST", sessionId }),

  /** Builds the URL to redirect the browser to in order to start the interactive "Aktueller User" login. */
  buildInteractiveLoginUrl: (orgUrl: string) => `${API_BASE_URL}/api/auth/login?orgUrl=${encodeURIComponent(orgUrl)}`,

  /** Verifies that a previously stored session id is still valid and returns its connection info. */
  getStatus: (sessionId: string) => request<ConnectResponse>("/api/connection/status", { sessionId }),

  /** Returns the language packs installed and enabled in the organization. */
  getLanguages: (sessionId: string) => request<LanguageDto[]>("/api/metadata/languages", { sessionId }),

  /** Returns all customizable tables, sorted by display name. */
  getTables: (sessionId: string) => request<TableListItemDto[]>("/api/metadata/tables", { sessionId }),

  /** Returns all global option sets, sorted by display name. */
  getGlobalOptionSets: (sessionId: string) =>
    request<OptionSetListItemDto[]>("/api/metadata/optionsets/global", { sessionId }),

  /** Loads all translatable items for a table in the given target language. */
  getTableTranslations: (sessionId: string, logicalName: string, lcid: number) =>
    request<TranslationSetDto>(`/api/translations/${encodeURIComponent(logicalName)}?lcid=${lcid}`, { sessionId }),

  /** Loads the translatable values of a single global option set in the given target language. */
  getGlobalOptionSetTranslations: (sessionId: string, name: string, lcid: number) =>
    request<TranslationSetDto>(`/api/translations/optionset/${encodeURIComponent(name)}?lcid=${lcid}`, {
      sessionId,
    }),

  /** Persists the changed translations for a table and publishes it. */
  saveTableTranslations: (sessionId: string, logicalName: string, body: SaveTranslationsRequest) =>
    request<SaveTranslationsResultDto>(`/api/translations/${encodeURIComponent(logicalName)}/save-and-publish`, {
      method: "POST",
      body,
      sessionId,
    }),

  /** Persists the changed values of a single global option set and publishes it. */
  saveGlobalOptionSetTranslations: (sessionId: string, name: string, body: SaveTranslationsRequest) =>
    request<SaveTranslationsResultDto>(`/api/translations/optionset/${encodeURIComponent(name)}/save-and-publish`, {
      method: "POST",
      body,
      sessionId,
    }),
};
