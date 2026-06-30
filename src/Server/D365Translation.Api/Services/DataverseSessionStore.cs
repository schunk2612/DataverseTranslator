using D365Translation.Api.Services.Exceptions;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.PowerPlatform.Dataverse.Client;

namespace D365Translation.Api.Services;

/// <summary>
/// <see cref="IDataverseSessionStore"/> implementation backed by <see cref="IMemoryCache"/>.
/// Sessions expire after a period of inactivity and the underlying <see cref="ServiceClient"/> is
/// disposed automatically when evicted.
/// </summary>
public sealed class DataverseSessionStore : IDataverseSessionStore
{
    private static readonly TimeSpan SessionIdleTimeout = TimeSpan.FromMinutes(30);

    private readonly IMemoryCache _cache;

    /// <summary>
    /// Creates a new <see cref="DataverseSessionStore"/>.
    /// </summary>
    public DataverseSessionStore(IMemoryCache cache)
    {
        _cache = cache;
    }

    /// <inheritdoc />
    public string CreateSession(ServiceClient serviceClient, string? organizationUrl)
    {
        var sessionId = Guid.NewGuid().ToString("N");

        var entryOptions = new MemoryCacheEntryOptions
        {
            SlidingExpiration = SessionIdleTimeout
        };
        entryOptions.RegisterPostEvictionCallback((_, value, _, _) =>
        {
            (value as ServiceClient)?.Dispose();
        });

        _cache.Set(BuildCacheKey(sessionId), serviceClient, entryOptions);
        return sessionId;
    }

    /// <inheritdoc />
    public ServiceClient GetServiceClient(string sessionId)
    {
        if (!string.IsNullOrWhiteSpace(sessionId) &&
            _cache.TryGetValue(BuildCacheKey(sessionId), out ServiceClient? serviceClient) &&
            serviceClient is not null)
        {
            return serviceClient;
        }

        throw new DataverseConnectionException("Die Sitzung ist ungültig oder abgelaufen. Bitte erneut verbinden.");
    }

    /// <inheritdoc />
    public void RemoveSession(string sessionId)
    {
        _cache.Remove(BuildCacheKey(sessionId));
    }

    private static string BuildCacheKey(string sessionId) => $"dataverse-session:{sessionId}";
}
