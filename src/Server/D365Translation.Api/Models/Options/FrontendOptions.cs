namespace D365Translation.Api.Models.Options;

/// <summary>
/// Configuration describing where the frontend (React app) is hosted, used to redirect back to it
/// after the interactive Entra ID login completes.
/// </summary>
public sealed class FrontendOptions
{
    /// <summary>
    /// Configuration section name used to bind these options from <c>appsettings.json</c>.
    /// </summary>
    public const string SectionName = "Frontend";

    /// <summary>
    /// Base URL of the frontend application, e.g. <c>http://localhost:5173</c>.
    /// </summary>
    public string BaseUrl { get; set; } = "http://localhost:5173";
}
