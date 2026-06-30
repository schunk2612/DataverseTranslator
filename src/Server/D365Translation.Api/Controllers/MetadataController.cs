using D365Translation.Api.Infrastructure;
using D365Translation.Api.Models.Dto;
using D365Translation.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace D365Translation.Api.Controllers;

/// <summary>
/// Exposes organization-level metadata (languages, tables, global option sets) for the connection
/// identified by the <c>X-Session-Id</c> header.
/// </summary>
[ApiController]
[Route("api/metadata")]
[RequireConnection]
public sealed class MetadataController : ControllerBase
{
    private readonly IMetadataService _metadataService;

    /// <summary>
    /// Creates a new <see cref="MetadataController"/>.
    /// </summary>
    public MetadataController(IMetadataService metadataService)
    {
        _metadataService = metadataService;
    }

    /// <summary>
    /// Returns the language packs installed and enabled in the organization.
    /// </summary>
    [HttpGet("languages")]
    public ActionResult<List<LanguageDto>> GetLanguages()
    {
        return Ok(_metadataService.GetLanguages(HttpContext.GetServiceClient()));
    }

    /// <summary>
    /// Returns all customizable tables, sorted by display name.
    /// </summary>
    [HttpGet("tables")]
    public ActionResult<List<TableListItemDto>> GetTables()
    {
        return Ok(_metadataService.GetTables(HttpContext.GetServiceClient()));
    }

    /// <summary>
    /// Returns all global option sets, sorted by display name.
    /// </summary>
    [HttpGet("optionsets/global")]
    public ActionResult<List<OptionSetListItemDto>> GetGlobalOptionSets()
    {
        return Ok(_metadataService.GetGlobalOptionSets(HttpContext.GetServiceClient()));
    }
}
