/** Supported ways of establishing a connection to a Dataverse environment. */
export type ConnectionAuthMode = "ApplicationUser" | "ConnectionString";

/** Request body for establishing an "Application User" or "Connection String" connection. */
export interface ConnectRequest {
  authMode: ConnectionAuthMode;
  url?: string;
  clientId?: string;
  clientSecret?: string;
  tenantId?: string;
  connectionString?: string;
}

/** Response returned after a connection attempt succeeded. */
export interface ConnectResponse {
  sessionId: string;
  organizationName: string | null;
  userFullName: string | null;
  organizationUrl: string | null;
}
