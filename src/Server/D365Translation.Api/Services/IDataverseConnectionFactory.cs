using Microsoft.PowerPlatform.Dataverse.Client;

namespace D365Translation.Api.Services;

/// <summary>
/// Builds connected <see cref="ServiceClient"/> instances for the three supported connection modes.
/// </summary>
public interface IDataverseConnectionFactory
{
    /// <summary>
    /// Connects using an application (client credentials) registration.
    /// </summary>
    /// <exception cref="Exceptions.DataverseConnectionException">Thrown when the connection could not be established.</exception>
    Task<ServiceClient> ConnectWithApplicationUserAsync(string url, string clientId, string clientSecret, string tenantId);

    /// <summary>
    /// Connects using a raw Dataverse connection string.
    /// </summary>
    /// <exception cref="Exceptions.DataverseConnectionException">Thrown when the connection could not be established.</exception>
    Task<ServiceClient> ConnectWithConnectionStringAsync(string connectionString);

    /// <summary>
    /// Connects using a previously acquired access token belonging to the interactively signed in user.
    /// The token provider is invoked by the <see cref="ServiceClient"/> whenever a (fresh) token is required.
    /// </summary>
    /// <exception cref="Exceptions.DataverseConnectionException">Thrown when the connection could not be established.</exception>
    Task<ServiceClient> ConnectWithUserTokenAsync(string organizationUrl, Func<string, Task<string>> tokenProviderFunction);
}
