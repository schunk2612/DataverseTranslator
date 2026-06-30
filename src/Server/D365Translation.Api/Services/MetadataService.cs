using System.Globalization;
using D365Translation.Api.Models.Dto;
using Microsoft.Crm.Sdk.Messages;
using Microsoft.PowerPlatform.Dataverse.Client;
using Microsoft.Xrm.Sdk;
using Microsoft.Xrm.Sdk.Messages;
using Microsoft.Xrm.Sdk.Metadata;
using Microsoft.Xrm.Sdk.Query;

namespace D365Translation.Api.Services;

/// <summary>
/// <see cref="IMetadataService"/> implementation using the Dataverse Metadata API.
/// </summary>
public sealed class MetadataService : IMetadataService
{
    /// <inheritdoc />
    public List<LanguageDto> GetLanguages(ServiceClient serviceClient)
    {
        var response = (RetrieveAvailableLanguagesResponse)serviceClient.Execute(new RetrieveAvailableLanguagesRequest());
        var baseLcid = GetBaseLanguageCode(serviceClient);

        return response.LocaleIds
            .Select(lcid => new LanguageDto
            {
                Lcid = lcid,
                DisplayName = DescribeLanguage(lcid),
                IsDefault = lcid == baseLcid
            })
            .OrderBy(l => l.DisplayName, StringComparer.CurrentCultureIgnoreCase)
            .ToList();
    }

    /// <inheritdoc />
    public int GetBaseLanguageCode(ServiceClient serviceClient)
    {
        var query = new QueryExpression("organization")
        {
            ColumnSet = new ColumnSet("languagecode"),
            TopCount = 1
        };

        var result = serviceClient.RetrieveMultiple(query);
        var organization = result.Entities.FirstOrDefault();
        return organization?.GetAttributeValue<int?>("languagecode") ?? 1033;
    }

    /// <inheritdoc />
    public List<TableListItemDto> GetTables(ServiceClient serviceClient)
    {
        var request = new RetrieveAllEntitiesRequest
        {
            EntityFilters = EntityFilters.Entity,
            RetrieveAsIfPublished = false
        };

        var response = (RetrieveAllEntitiesResponse)serviceClient.Execute(request);
        var baseLcid = GetBaseLanguageCode(serviceClient);

        return response.EntityMetadata
            .Where(e => e.IsCustomizable?.Value == true && !string.IsNullOrEmpty(e.LogicalName))
            .Select(e => new TableListItemDto
            {
                LogicalName = e.LogicalName,
                DisplayName = string.IsNullOrEmpty(LabelHelper.GetDefaultText(e.DisplayName, baseLcid))
                    ? e.LogicalName
                    : LabelHelper.GetDefaultText(e.DisplayName, baseLcid),
                IsCustomEntity = e.IsCustomEntity ?? false
            })
            .OrderBy(t => t.DisplayName, StringComparer.CurrentCultureIgnoreCase)
            .ToList();
    }

    /// <inheritdoc />
    public List<OptionSetListItemDto> GetGlobalOptionSets(ServiceClient serviceClient)
    {
        var response = (RetrieveAllOptionSetsResponse)serviceClient.Execute(new RetrieveAllOptionSetsRequest());
        var baseLcid = GetBaseLanguageCode(serviceClient);

        return response.OptionSetMetadata
            .OfType<OptionSetMetadata>()
            .Where(os => !string.IsNullOrEmpty(os.Name))
            .Select(os => new OptionSetListItemDto
            {
                Name = os.Name,
                DisplayName = string.IsNullOrEmpty(LabelHelper.GetDefaultText(os.DisplayName, baseLcid))
                    ? os.Name
                    : LabelHelper.GetDefaultText(os.DisplayName, baseLcid)
            })
            .OrderBy(o => o.DisplayName, StringComparer.CurrentCultureIgnoreCase)
            .ToList();
    }

    /// <summary>
    /// Builds a human readable display name for an LCID using <see cref="CultureInfo"/>, falling back
    /// to the raw LCID if the culture is unknown to .NET.
    /// </summary>
    private static string DescribeLanguage(int lcid)
    {
        try
        {
            var culture = CultureInfo.GetCultureInfo(lcid);
            return $"{culture.DisplayName} ({lcid})";
        }
        catch (CultureNotFoundException)
        {
            return lcid.ToString(CultureInfo.InvariantCulture);
        }
    }
}
