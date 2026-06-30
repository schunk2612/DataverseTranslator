using Microsoft.PowerPlatform.Dataverse.Client;

namespace D365Translation.Api.Services;

/// <summary>
/// Holds the live <see cref="ServiceClient"/> instances for active connections, keyed by an opaque
/// session id handed out to the frontend. Since the application is stateless apart from this cache,
/// connections are lost when the backend process restarts.
/// </summary>
public interface IDataverseSessionStore
{
    /// <summary>
    /// Stores a connected <see cref="ServiceClient"/> and returns a new session id identifying it.
    /// </summary>
    string CreateSession(ServiceClient serviceClient, string? organizationUrl);

    /// <summary>
    /// Retrieves the <see cref="ServiceClient"/> for the given session id.
    /// </summary>
    /// <exception cref="Exceptions.DataverseConnectionException">Thrown when the session does not exist or has expired.</exception>
    ServiceClient GetServiceClient(string sessionId);

    /// <summary>
    /// Removes and disposes the session, if it exists.
    /// </summary>
    void RemoveSession(string sessionId);
}
