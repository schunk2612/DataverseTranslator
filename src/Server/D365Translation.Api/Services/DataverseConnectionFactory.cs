using D365Translation.Api.Services.Exceptions;
using Microsoft.PowerPlatform.Dataverse.Client;

namespace D365Translation.Api.Services;

/// <summary>
/// <see cref="IDataverseConnectionFactory"/> implementation using
/// <c>Microsoft.PowerPlatform.Dataverse.Client.ServiceClient</c>.
/// </summary>
public sealed class DataverseConnectionFactory : IDataverseConnectionFactory
{
    private readonly ILogger<DataverseConnectionFactory> _logger;

    /// <summary>
    /// Creates a new <see cref="DataverseConnectionFactory"/>.
    /// </summary>
    public DataverseConnectionFactory(ILogger<DataverseConnectionFactory> logger)
    {
        _logger = logger;
    }

    /// <inheritdoc />
    public Task<ServiceClient> ConnectWithApplicationUserAsync(string url, string clientId, string clientSecret, string tenantId)
    {
        if (!Uri.TryCreate(url, UriKind.Absolute, out var instanceUri))
        {
            throw new DataverseConnectionException($"Die Umgebungs-URL '{url}' ist ungültig.");
        }

        var serviceClient = new ServiceClient(instanceUri, clientId, clientSecret, useUniqueInstance: true, logger: _logger);
        return EnsureReadyAsync(serviceClient);
    }

    /// <inheritdoc />
    public Task<ServiceClient> ConnectWithConnectionStringAsync(string connectionString)
    {
        var serviceClient = new ServiceClient(connectionString);
        return EnsureReadyAsync(serviceClient);
    }

    /// <inheritdoc />
    public Task<ServiceClient> ConnectWithUserTokenAsync(string organizationUrl, Func<string, Task<string>> tokenProviderFunction)
    {
        if (!Uri.TryCreate(organizationUrl, UriKind.Absolute, out var instanceUri))
        {
            throw new DataverseConnectionException($"Die Umgebungs-URL '{organizationUrl}' ist ungültig.");
        }

        var serviceClient = new ServiceClient(instanceUri, tokenProviderFunction, useUniqueInstance: true, logger: _logger);
        return EnsureReadyAsync(serviceClient);
    }

    /// <summary>
    /// Validates that the given <see cref="ServiceClient"/> connected successfully, disposing it and
    /// throwing a <see cref="DataverseConnectionException"/> otherwise.
    /// </summary>
    private static Task<ServiceClient> EnsureReadyAsync(ServiceClient serviceClient)
    {
        if (!serviceClient.IsReady)
        {
            var error = serviceClient.LastError;
            serviceClient.Dispose();
            throw new DataverseConnectionException(
                string.IsNullOrWhiteSpace(error)
                    ? "Die Verbindung zu Dynamics 365 konnte nicht hergestellt werden."
                    : $"Die Verbindung zu Dynamics 365 konnte nicht hergestellt werden: {error}");
        }

        return Task.FromResult(serviceClient);
    }
}
