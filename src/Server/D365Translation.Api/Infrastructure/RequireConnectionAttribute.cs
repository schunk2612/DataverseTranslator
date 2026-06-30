using D365Translation.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.PowerPlatform.Dataverse.Client;

namespace D365Translation.Api.Infrastructure;

/// <summary>
/// Action filter that resolves the <see cref="ServiceClient"/> for the session identified by the
/// <c>X-Session-Id</c> request header and makes it available via <see cref="HttpContextServiceClientExtensions.GetServiceClient"/>.
/// Returns <c>401 Unauthorized</c> if the header is missing or the session is unknown/expired.
/// </summary>
public sealed class RequireConnectionAttribute : Attribute, IAsyncActionFilter
{
    /// <summary>
    /// Name of the HTTP request header carrying the session id issued by <c>POST /api/connection/connect</c>.
    /// </summary>
    public const string SessionHeaderName = "X-Session-Id";

    /// <inheritdoc />
    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        var sessionStore = context.HttpContext.RequestServices.GetRequiredService<IDataverseSessionStore>();

        if (!context.HttpContext.Request.Headers.TryGetValue(SessionHeaderName, out var sessionIdValues) ||
            string.IsNullOrWhiteSpace(sessionIdValues))
        {
            context.Result = new UnauthorizedObjectResult(new { message = $"Der Header '{SessionHeaderName}' fehlt." });
            return;
        }

        try
        {
            var serviceClient = sessionStore.GetServiceClient(sessionIdValues.ToString());
            context.HttpContext.Items[nameof(ServiceClient)] = serviceClient;
        }
        catch (Services.Exceptions.DataverseConnectionException ex)
        {
            context.Result = new UnauthorizedObjectResult(new { message = ex.Message });
            return;
        }

        await next();
    }
}

/// <summary>
/// Extension methods to access the current request's <see cref="ServiceClient"/>, as resolved by
/// <see cref="RequireConnectionAttribute"/>.
/// </summary>
public static class HttpContextServiceClientExtensions
{
    /// <summary>
    /// Gets the <see cref="ServiceClient"/> resolved for the current request.
    /// </summary>
    /// <exception cref="InvalidOperationException">Thrown if called on an action not decorated with <see cref="RequireConnectionAttribute"/>.</exception>
    public static ServiceClient GetServiceClient(this HttpContext httpContext)
    {
        if (httpContext.Items[nameof(ServiceClient)] is ServiceClient serviceClient)
        {
            return serviceClient;
        }

        throw new InvalidOperationException(
            $"Keine Dataverse-Verbindung vorhanden. Die Aktion muss mit [{nameof(RequireConnectionAttribute)}] versehen sein.");
    }
}
