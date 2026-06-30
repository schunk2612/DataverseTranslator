namespace D365Translation.Api.Models.Dto;

/// <summary>
/// Supported ways of establishing a connection to a Dataverse environment.
/// </summary>
public enum ConnectionAuthMode
{
    /// <summary>
    /// Server-to-server authentication using an application (client credentials) registration.
    /// </summary>
    ApplicationUser,

    /// <summary>
    /// A raw Dataverse connection string supplied by the user.
    /// </summary>
    ConnectionString
}

/// <summary>
/// Request body for <c>POST /api/connection/connect</c>. Used for the
/// <see cref="ConnectionAuthMode.ApplicationUser"/> and <see cref="ConnectionAuthMode.ConnectionString"/> modes.
/// The interactive "current user" mode does not use this endpoint, see <c>AuthController</c> instead.
/// </summary>
public sealed class ConnectRequest
{
    /// <summary>
    /// The authentication mode to use for this connection attempt.
    /// </summary>
    public ConnectionAuthMode AuthMode { get; set; }

    /// <summary>
    /// The Dataverse environment URL, e.g. <c>https://contoso.crm4.dynamics.com</c>.
    /// Required for <see cref="ConnectionAuthMode.ApplicationUser"/>.
    /// </summary>
    public string? Url { get; set; }

    /// <summary>
    /// Application (client) ID of the app registration. Required for <see cref="ConnectionAuthMode.ApplicationUser"/>.
    /// </summary>
    public string? ClientId { get; set; }

    /// <summary>
    /// Client secret of the app registration. Required for <see cref="ConnectionAuthMode.ApplicationUser"/>.
    /// </summary>
    public string? ClientSecret { get; set; }

    /// <summary>
    /// Directory (tenant) ID. Required for <see cref="ConnectionAuthMode.ApplicationUser"/>.
    /// </summary>
    public string? TenantId { get; set; }

    /// <summary>
    /// A complete Dataverse connection string. Required for <see cref="ConnectionAuthMode.ConnectionString"/>.
    /// </summary>
    public string? ConnectionString { get; set; }
}

/// <summary>
/// Response returned after a connection attempt succeeded.
/// </summary>
public sealed class ConnectResponse
{
    /// <summary>
    /// Opaque identifier the client must send via the <c>X-Session-Id</c> header on subsequent requests.
    /// </summary>
    public required string SessionId { get; set; }

    /// <summary>
    /// Friendly name of the connected Dataverse organization.
    /// </summary>
    public string? OrganizationName { get; set; }

    /// <summary>
    /// Full name of the user the connection is operating as.
    /// </summary>
    public string? UserFullName { get; set; }

    /// <summary>
    /// The Dataverse environment URL that was connected to.
    /// </summary>
    public string? OrganizationUrl { get; set; }
}
