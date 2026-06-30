using D365Translation.Api.Models.Options;
using D365Translation.Api.Services.Exceptions;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;
using Microsoft.Identity.Client;

namespace D365Translation.Api.Services;

/// <summary>
/// <see cref="IInteractiveAuthService"/> implementation using MSAL's
/// <see cref="IConfidentialClientApplication"/> to run the OAuth authorization code flow on behalf of
/// the interactively signed in user.
/// </summary>
public sealed class InteractiveAuthService : IInteractiveAuthService
{
    private static readonly TimeSpan PendingLoginTimeout = TimeSpan.FromMinutes(10);

    private readonly IConfidentialClientApplication _app;
    private readonly EntraIdOptions _options;
    private readonly IMemoryCache _cache;

    /// <summary>
    /// Creates a new <see cref="InteractiveAuthService"/>.
    /// </summary>
    public InteractiveAuthService(IOptions<EntraIdOptions> options, IMemoryCache cache)
    {
        _options = options.Value;
        _cache = cache;

        _app = ConfidentialClientApplicationBuilder.Create(_options.ClientId)
            .WithClientSecret(_options.ClientSecret)
            .WithAuthority(AzureCloudInstance.AzurePublic, _options.TenantId)
            .WithRedirectUri(_options.RedirectUri)
            .Build();
    }

    /// <inheritdoc />
    public string BuildAuthorizationUrl(string organizationUrl)
    {
        var state = Guid.NewGuid().ToString("N");
        _cache.Set(BuildPendingLoginCacheKey(state), organizationUrl, PendingLoginTimeout);

        var scopes = new[] { $"{organizationUrl.TrimEnd('/')}/.default" };

        var authUrl = _app.GetAuthorizationRequestUrl(scopes)
            .WithRedirectUri(_options.RedirectUri)
            .WithExtraQueryParameters(new Dictionary<string, string> { ["state"] = state })
            .ExecuteAsync()
            .GetAwaiter()
            .GetResult();

        return authUrl.ToString();
    }

    /// <inheritdoc />
    public async Task<InteractiveAuthResult> CompleteLoginAsync(string code, string state)
    {
        if (!_cache.TryGetValue(BuildPendingLoginCacheKey(state), out string? organizationUrl) || organizationUrl is null)
        {
            throw new DataverseConnectionException("Der Anmeldevorgang ist abgelaufen oder ungültig. Bitte erneut verbinden.");
        }

        _cache.Remove(BuildPendingLoginCacheKey(state));

        var scopes = new[] { $"{organizationUrl.TrimEnd('/')}/.default" };

        AuthenticationResult result;
        try
        {
            result = await _app.AcquireTokenByAuthorizationCode(scopes, code).ExecuteAsync();
        }
        catch (MsalException ex)
        {
            throw new DataverseConnectionException($"Die Anmeldung bei Microsoft Entra ID ist fehlgeschlagen: {ex.Message}", ex);
        }

        var account = result.Account;

        Task<string> TokenProvider(string resource)
        {
            return AcquireTokenSilentAsync(resource, account);
        }

        return new InteractiveAuthResult(organizationUrl, result.Account?.Username, TokenProvider);
    }

    /// <summary>
    /// Acquires a fresh access token for the given Dataverse resource using MSAL's silent token cache,
    /// transparently refreshing the token when it has expired. Called by the Dataverse ServiceClient
    /// whenever it needs a (new) access token.
    /// </summary>
    private async Task<string> AcquireTokenSilentAsync(string resource, IAccount? account)
    {
        if (account is null)
        {
            throw new DataverseConnectionException("Für diese Sitzung liegt kein angemeldetes Benutzerkonto vor.");
        }

        var scopes = new[] { $"{resource.TrimEnd('/')}/.default" };

        try
        {
            var result = await _app.AcquireTokenSilent(scopes, account).ExecuteAsync();
            return result.AccessToken;
        }
        catch (MsalUiRequiredException ex)
        {
            throw new DataverseConnectionException("Die Sitzung ist abgelaufen, bitte erneut anmelden.", ex);
        }
    }

    private static string BuildPendingLoginCacheKey(string state) => $"pending-login:{state}";
}
