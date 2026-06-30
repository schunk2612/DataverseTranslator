using D365Translation.Api.Infrastructure;
using D365Translation.Api.Models.Dto;
using D365Translation.Api.Services;
using D365Translation.Api.Services.Exceptions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Crm.Sdk.Messages;
using Microsoft.PowerPlatform.Dataverse.Client;

namespace D365Translation.Api.Controllers;

/// <summary>
/// Establishes and tears down Dataverse connections for the "Application User" and "Connection String"
/// modes. The interactive "current user" mode is handled by <see cref="AuthController"/>.
/// </summary>
[ApiController]
[Route("api/connection")]
public sealed class ConnectionController : ControllerBase
{
    private readonly IDataverseConnectionFactory _connectionFactory;
    private readonly IDataverseSessionStore _sessionStore;
    private readonly ILogger<ConnectionController> _logger;

    /// <summary>
    /// Creates a new <see cref="ConnectionController"/>.
    /// </summary>
    public ConnectionController(
        IDataverseConnectionFactory connectionFactory,
        IDataverseSessionStore sessionStore,
        ILogger<ConnectionController> logger)
    {
        _connectionFactory = connectionFactory;
        _sessionStore = sessionStore;
        _logger = logger;
    }

    /// <summary>
    /// Establishes a new Dataverse connection using either the "Application User" or "Connection String" mode.
    /// </summary>
    [HttpPost("connect")]
    public async Task<ActionResult<ConnectResponse>> Connect([FromBody] ConnectRequest request)
    {
        ServiceClient serviceClient;

        try
        {
            serviceClient = request.AuthMode switch
            {
                ConnectionAuthMode.ApplicationUser => await ConnectApplicationUserAsync(request),
                ConnectionAuthMode.ConnectionString => await ConnectConnectionStringAsync(request),
                _ => throw new DataverseConnectionException("Dieser Verbindungsmodus wird über diesen Endpunkt nicht unterstützt.")
            };
        }
        catch (DataverseConnectionException ex)
        {
            _logger.LogWarning(ex, "Dataverse-Verbindung fehlgeschlagen");
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status400BadRequest, title: "Verbindung fehlgeschlagen");
        }

        var sessionId = _sessionStore.CreateSession(serviceClient, serviceClient.ConnectedOrgPublishedEndpoints?.Values.FirstOrDefault());
        return Ok(BuildConnectResponse(serviceClient, sessionId));
    }

    /// <summary>
    /// Closes the connection identified by the <c>X-Session-Id</c> header and frees the underlying
    /// <see cref="ServiceClient"/>.
    /// </summary>
    [HttpPost("disconnect")]
    public IActionResult Disconnect()
    {
        if (Request.Headers.TryGetValue(RequireConnectionAttribute.SessionHeaderName, out var sessionId))
        {
            _sessionStore.RemoveSession(sessionId.ToString());
        }

        return NoContent();
    }

    /// <summary>
    /// Returns information about the connection identified by the <c>X-Session-Id</c> header, allowing
    /// the frontend to verify that a previously stored session id is still valid.
    /// </summary>
    [HttpGet("status")]
    [RequireConnection]
    public ActionResult<ConnectResponse> Status()
    {
        var sessionId = Request.Headers[RequireConnectionAttribute.SessionHeaderName].ToString();
        return Ok(BuildConnectResponse(HttpContext.GetServiceClient(), sessionId));
    }

    private async Task<ServiceClient> ConnectApplicationUserAsync(ConnectRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Url) ||
            string.IsNullOrWhiteSpace(request.ClientId) ||
            string.IsNullOrWhiteSpace(request.ClientSecret) ||
            string.IsNullOrWhiteSpace(request.TenantId))
        {
            throw new DataverseConnectionException("Url, ClientId, ClientSecret und TenantId sind für diesen Verbindungsmodus erforderlich.");
        }

        return await _connectionFactory.ConnectWithApplicationUserAsync(request.Url, request.ClientId, request.ClientSecret, request.TenantId);
    }

    private async Task<ServiceClient> ConnectConnectionStringAsync(ConnectRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.ConnectionString))
        {
            throw new DataverseConnectionException("ConnectionString ist für diesen Verbindungsmodus erforderlich.");
        }

        return await _connectionFactory.ConnectWithConnectionStringAsync(request.ConnectionString);
    }

    private static ConnectResponse BuildConnectResponse(ServiceClient serviceClient, string sessionId)
    {
        var whoAmI = (WhoAmIResponse)serviceClient.Execute(new WhoAmIRequest());
        var userInfo = serviceClient.Retrieve("systemuser", whoAmI.UserId, new Microsoft.Xrm.Sdk.Query.ColumnSet("fullname"));

        return new ConnectResponse
        {
            SessionId = sessionId,
            OrganizationName = serviceClient.ConnectedOrgFriendlyName,
            UserFullName = userInfo.GetAttributeValue<string>("fullname"),
            OrganizationUrl = serviceClient.ConnectedOrgPublishedEndpoints?.Values.FirstOrDefault()
        };
    }
}
