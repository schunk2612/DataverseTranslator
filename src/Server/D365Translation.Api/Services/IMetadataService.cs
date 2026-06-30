using D365Translation.Api.Models.Dto;
using Microsoft.PowerPlatform.Dataverse.Client;

namespace D365Translation.Api.Services;

/// <summary>
/// Reads organization-level metadata (languages, tables, global option sets) from Dataverse.
/// </summary>
public interface IMetadataService
{
    /// <summary>
    /// Returns the language packs installed and enabled in the organization, including which one is
    /// the organization's base language.
    /// </summary>
    List<LanguageDto> GetLanguages(ServiceClient serviceClient);

    /// <summary>
    /// Returns the LCID of the organization's base (default) language.
    /// </summary>
    int GetBaseLanguageCode(ServiceClient serviceClient);

    /// <summary>
    /// Returns all customizable tables, sorted by display name.
    /// </summary>
    List<TableListItemDto> GetTables(ServiceClient serviceClient);

    /// <summary>
    /// Returns all global option sets, sorted by display name.
    /// </summary>
    List<OptionSetListItemDto> GetGlobalOptionSets(ServiceClient serviceClient);
}
