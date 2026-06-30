using D365Translation.Api.Models.Options;
using D365Translation.Api.Services;
using D365Translation.Api.Services.Exceptions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace D365Translation.Api.Controllers;

/// <summary>
/// Drives the interactive "Aktueller User" connection mode: redirects the browser to Entra ID for
/// sign-in and, on callback, exchanges the resulting code for tokens and establishes the Dataverse
/// connection on behalf of the signed in user.
/// </summary>
[ApiController]
[Route("api/auth")]
public sealed class AuthController : ControllerBase
{
    private readonly IInteractiveAuthService _interactiveAuthService;
    private readonly IDataverseConnectionFactory _connectionFactory;
    private readonly IDataverseSessionStore _sessionStore;
    private readonly FrontendOptions _frontendOptions;
    private readonly ILogger<AuthController> _logger;

    /// <summary>
    /// Creates a new <see cref="AuthController"/>.
    /// </summary>
    public AuthController(
        IInteractiveAuthService interactiveAuthService,
        IDataverseConnectionFactory connectionFactory,
        IDataverseSessionStore sessionStore,
        IOptions<FrontendOptions> frontendOptions,
        ILogger<AuthController> logger)
    {
        _interactiveAuthService = interactiveAuthService;
        _connectionFactory = connectionFactory;
        _sessionStore = sessionStore;
        _frontendOptions = frontendOptions.Value;
        _logger = logger;
    }

    /// <summary>
    /// Starts the interactive login by redirecting the browser to the Entra ID authorization endpoint
    /// for the given Dataverse environment.
    /// </summary>
    /// <param name="orgUrl">The Dataverse environment URL to connect to, e.g. <c>https://contoso.crm4.dynamics.com</c>.</param>
    [HttpGet("login")]
    public IActionResult Login([FromQuery] string orgUrl)
    {
        if (string.IsNullOrWhiteSpace(orgUrl))
        {
            return BadRequest(new { message = "Der Query-Parameter 'orgUrl' ist erforderlich." });
        }

        var authorizationUrl = _interactiveAuthService.BuildAuthorizationUrl(orgUrl);
        return Redirect(authorizationUrl);
    }

    /// <summary>
    /// Entra ID redirects back to this endpoint after the user has signed in. Exchanges the
    /// authorization code for tokens, establishes the Dataverse connection and redirects the browser
    /// back to the frontend with the resulting session id.
    /// </summary>
    [HttpGet("callback")]
    public async Task<IActionResult> Callback([FromQuery] string code, [FromQuery] string state, [FromQuery] string? error, [FromQuery] string? error_description)
    {
        if (!string.IsNullOrWhiteSpace(error))
        {
            return Redirect(BuildFrontendCallbackUrl(error: error_description ?? error));
        }

        try
        {
            var loginResult = await _interactiveAuthService.CompleteLoginAsync(code, state);
            var serviceClient = await _connectionFactory.ConnectWithUserTokenAsync(loginResult.OrganizationUrl, loginResult.TokenProviderFunction);
            var sessionId = _sessionStore.CreateSession(serviceClient, loginResult.OrganizationUrl);

            return Redirect(BuildFrontendCallbackUrl(sessionId: sessionId));
        }
        catch (DataverseConnectionException ex)
        {
            _logger.LogWarning(ex, "Interaktive Anmeldung fehlgeschlagen");
            return Redirect(BuildFrontendCallbackUrl(error: ex.Message));
        }
    }

    private string BuildFrontendCallbackUrl(string? sessionId = null, string? error = null)
    {
        var baseUrl = _frontendOptions.BaseUrl.TrimEnd('/');
        var query = sessionId is not null
            ? $"sessionId={Uri.EscapeDataString(sessionId)}"
            : $"error={Uri.EscapeDataString(error ?? "Unbekannter Fehler")}";

        return $"{baseUrl}/connect-callback?{query}";
    }
}
