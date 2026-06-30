namespace D365Translation.Api.Models.Options;

/// <summary>
/// Configuration required to perform the interactive ("current user") OAuth authorization code
/// flow against Microsoft Entra ID for the "Aktueller User" connection mode.
/// </summary>
public sealed class EntraIdOptions
{
    /// <summary>
    /// Configuration section name used to bind these options from <c>appsettings.json</c>.
    /// </summary>
    public const string SectionName = "EntraId";

    /// <summary>
    /// Application (client) ID of the Entra ID app registration used for the interactive login.
    /// </summary>
    public string ClientId { get; set; } = string.Empty;

    /// <summary>
    /// Directory (tenant) ID of the Entra ID tenant the app registration belongs to.
    /// </summary>
    public string TenantId { get; set; } = string.Empty;

    /// <summary>
    /// Client secret of the app registration. Required because the authorization code flow is
    /// executed as a confidential client from the backend.
    /// </summary>
    public string ClientSecret { get; set; } = string.Empty;

    /// <summary>
    /// Redirect URI registered on the app registration that Entra ID will redirect back to after
    /// the user has authenticated, e.g. <c>https://localhost:5173/api/auth/callback</c>.
    /// </summary>
    public string RedirectUri { get; set; } = string.Empty;
}
