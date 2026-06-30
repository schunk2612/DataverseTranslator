using D365Translation.Api.Models.Dto;
using Microsoft.PowerPlatform.Dataverse.Client;

namespace D365Translation.Api.Services;

/// <summary>
/// Reads and persists the translatable columns, form labels and option set values for a table, or the
/// values of a standalone global option set.
/// </summary>
public interface ITranslationService
{
    /// <summary>
    /// Loads all translatable items (columns, form tab/section/cell labels, local option set values)
    /// for the given table.
    /// </summary>
    TranslationSetDto GetTableTranslations(ServiceClient serviceClient, string entityLogicalName, int targetLcid);

    /// <summary>
    /// Loads the translatable option values of a single global option set.
    /// </summary>
    TranslationSetDto GetGlobalOptionSetTranslations(ServiceClient serviceClient, string optionSetName, int targetLcid);

    /// <summary>
    /// Persists the changed columns, form labels and local option set values for a table and publishes it.
    /// </summary>
    SaveTranslationsResultDto SaveTableTranslations(ServiceClient serviceClient, string entityLogicalName, SaveTranslationsRequest request);

    /// <summary>
    /// Persists the changed values of a single global option set and publishes it.
    /// </summary>
    SaveTranslationsResultDto SaveGlobalOptionSetTranslations(ServiceClient serviceClient, string optionSetName, int lcid, List<OptionSetValueSaveItem> items);
}
