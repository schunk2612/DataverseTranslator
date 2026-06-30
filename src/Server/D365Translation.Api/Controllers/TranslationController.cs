using D365Translation.Api.Infrastructure;
using D365Translation.Api.Models.Dto;
using D365Translation.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace D365Translation.Api.Controllers;

/// <summary>
/// Loads, saves and publishes translations for a table or a standalone global option set, for the
/// connection identified by the <c>X-Session-Id</c> header.
/// </summary>
[ApiController]
[Route("api/translations")]
[RequireConnection]
public sealed class TranslationController : ControllerBase
{
    private readonly ITranslationService _translationService;

    /// <summary>
    /// Creates a new <see cref="TranslationController"/>.
    /// </summary>
    public TranslationController(ITranslationService translationService)
    {
        _translationService = translationService;
    }

    /// <summary>
    /// Loads all translatable columns, form labels and local option set values for a table.
    /// </summary>
    [HttpGet("{logicalName}")]
    public ActionResult<TranslationSetDto> GetTableTranslations(string logicalName, [FromQuery] int lcid)
    {
        return Ok(_translationService.GetTableTranslations(HttpContext.GetServiceClient(), logicalName, lcid));
    }

    /// <summary>
    /// Loads the translatable values of a single global option set.
    /// </summary>
    [HttpGet("optionset/{name}")]
    public ActionResult<TranslationSetDto> GetGlobalOptionSetTranslations(string name, [FromQuery] int lcid)
    {
        return Ok(_translationService.GetGlobalOptionSetTranslations(HttpContext.GetServiceClient(), name, lcid));
    }

    /// <summary>
    /// Persists the changed columns, form labels and local option set values for a table and publishes it.
    /// </summary>
    [HttpPost("{logicalName}/save-and-publish")]
    public ActionResult<SaveTranslationsResultDto> SaveTableTranslations(string logicalName, [FromBody] SaveTranslationsRequest request)
    {
        return Ok(_translationService.SaveTableTranslations(HttpContext.GetServiceClient(), logicalName, request));
    }

    /// <summary>
    /// Persists the changed values of a single global option set and publishes it.
    /// </summary>
    [HttpPost("optionset/{name}/save-and-publish")]
    public ActionResult<SaveTranslationsResultDto> SaveGlobalOptionSetTranslations(string name, [FromBody] SaveTranslationsRequest request)
    {
        return Ok(_translationService.SaveGlobalOptionSetTranslations(HttpContext.GetServiceClient(), name, request.Lcid, request.OptionSetValues));
    }
}
