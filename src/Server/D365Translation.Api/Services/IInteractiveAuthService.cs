namespace D365Translation.Api.Services;

/// <summary>
/// Drives the OAuth authorization code flow used to connect to Dataverse "as the current user".
/// </summary>
public interface IInteractiveAuthService
{
    /// <summary>
    /// Builds the Entra ID authorization URL the browser should be redirected to in order to sign in
    /// the user for the given Dataverse environment, and remembers the pending request under a
    /// freshly generated state value.
    /// </summary>
    /// <param name="organizationUrl">The Dataverse environment URL the user wants to connect to.</param>
    /// <returns>The absolute authorization URL to redirect the browser to.</returns>
    string BuildAuthorizationUrl(string organizationUrl);

    /// <summary>
    /// Completes the authorization code flow for a previously started login (see <see cref="BuildAuthorizationUrl"/>),
    /// exchanging the authorization code for tokens and producing a token provider function suitable
    /// for <see cref="IDataverseConnectionFactory.ConnectWithUserTokenAsync"/>.
    /// </summary>
    /// <param name="code">The authorization code returned by Entra ID.</param>
    /// <param name="state">The state value returned by Entra ID, used to look up the pending request.</param>
    /// <exception cref="Exceptions.DataverseConnectionException">Thrown when the state is unknown/expired or the token exchange fails.</exception>
    Task<InteractiveAuthResult> CompleteLoginAsync(string code, string state);
}

/// <summary>
/// Result of a completed interactive login.
/// </summary>
/// <param name="OrganizationUrl">The Dataverse environment URL the user authenticated for.</param>
/// <param name="UserDisplayName">Display name of the signed in user, if available.</param>
/// <param name="TokenProviderFunction">Token provider function to pass to the Dataverse ServiceClient.</param>
public sealed record InteractiveAuthResult(
    string OrganizationUrl,
    string? UserDisplayName,
    Func<string, Task<string>> TokenProviderFunction);
