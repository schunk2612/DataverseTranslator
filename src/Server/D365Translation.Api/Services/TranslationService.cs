using D365Translation.Api.Models.Dto;
using Microsoft.Crm.Sdk.Messages;
using Microsoft.PowerPlatform.Dataverse.Client;
using Microsoft.Xrm.Sdk;
using Microsoft.Xrm.Sdk.Messages;
using Microsoft.Xrm.Sdk.Metadata;
using Microsoft.Xrm.Sdk.Query;

namespace D365Translation.Api.Services;

/// <summary>
/// <see cref="ITranslationService"/> implementation orchestrating the Dataverse Metadata API, the
/// <c>systemform</c> table and <see cref="IFormXmlLabelService"/>.
/// </summary>
public sealed class TranslationService : ITranslationService
{
    private readonly IMetadataService _metadataService;
    private readonly IFormXmlLabelService _formXmlLabelService;

    /// <summary>
    /// Creates a new <see cref="TranslationService"/>.
    /// </summary>
    public TranslationService(IMetadataService metadataService, IFormXmlLabelService formXmlLabelService)
    {
        _metadataService = metadataService;
        _formXmlLabelService = formXmlLabelService;
    }

    /// <inheritdoc />
    public TranslationSetDto GetTableTranslations(ServiceClient serviceClient, string entityLogicalName, int targetLcid)
    {
        var baseLcid = _metadataService.GetBaseLanguageCode(serviceClient);
        var entityMetadata = RetrieveEntityMetadata(serviceClient, entityLogicalName);

        var dto = new TranslationSetDto { EntityLogicalName = entityLogicalName };

        foreach (var attribute in entityMetadata.Attributes.Where(a => a.AttributeOf is null && a.DisplayName is not null))
        {
            dto.Columns.Add(new ColumnTranslationItemDto
            {
                LogicalName = attribute.LogicalName,
                DefaultLabel = LabelHelper.GetDefaultText(attribute.DisplayName, baseLcid),
                TranslatedLabel = LabelHelper.GetText(attribute.DisplayName, targetLcid)
            });

            foreach (var option in GetLocalOptions(attribute))
            {
                dto.OptionSetValues.Add(new OptionSetValueTranslationItemDto
                {
                    EntityLogicalName = entityLogicalName,
                    AttributeLogicalName = attribute.LogicalName,
                    OptionValue = option.Value!.Value,
                    DefaultLabel = LabelHelper.GetDefaultText(option.Label, baseLcid),
                    TranslatedLabel = LabelHelper.GetText(option.Label, targetLcid)
                });
            }
        }

        foreach (var form in RetrieveForms(serviceClient, entityLogicalName))
        {
            var formId = form.GetAttributeValue<Guid>("formid");
            var formName = form.GetAttributeValue<string>("name") ?? formId.ToString();
            var formXml = form.GetAttributeValue<string>("formxml") ?? string.Empty;

            foreach (var label in _formXmlLabelService.ExtractLabels(formXml))
            {
                var item = new FormLabelTranslationItemDto
                {
                    FormId = formId,
                    FormName = formName,
                    ObjectId = label.ObjectId,
                    LogicalName = label.Name,
                    DefaultLabel = label.LabelsByLcid.GetValueOrDefault(baseLcid, string.Empty),
                    TranslatedLabel = label.LabelsByLcid.GetValueOrDefault(targetLcid, string.Empty)
                };

                var bucket = label.ElementType switch
                {
                    FormXmlLabelElementType.Tab => dto.Forms,
                    FormXmlLabelElementType.Section => dto.Sections,
                    FormXmlLabelElementType.Cell => dto.FormColumns,
                    _ => dto.FormColumns
                };
                bucket.Add(item);
            }
        }

        return dto;
    }

    /// <inheritdoc />
    public TranslationSetDto GetGlobalOptionSetTranslations(ServiceClient serviceClient, string optionSetName, int targetLcid)
    {
        var baseLcid = _metadataService.GetBaseLanguageCode(serviceClient);
        var optionSet = RetrieveGlobalOptionSet(serviceClient, optionSetName);

        var dto = new TranslationSetDto();
        foreach (var option in GetOptions(optionSet))
        {
            dto.OptionSetValues.Add(new OptionSetValueTranslationItemDto
            {
                OptionSetName = optionSetName,
                OptionValue = option.Value!.Value,
                DefaultLabel = LabelHelper.GetDefaultText(option.Label, baseLcid),
                TranslatedLabel = LabelHelper.GetText(option.Label, targetLcid)
            });
        }

        return dto;
    }

    /// <inheritdoc />
    public SaveTranslationsResultDto SaveTableTranslations(ServiceClient serviceClient, string entityLogicalName, SaveTranslationsRequest request)
    {
        var entityMetadata = RetrieveEntityMetadata(serviceClient, entityLogicalName);
        var requests = new OrganizationRequestCollection();

        foreach (var item in request.Columns)
        {
            var attribute = entityMetadata.Attributes.FirstOrDefault(a => a.LogicalName == item.LogicalName);
            if (attribute is null)
            {
                continue;
            }

            attribute.DisplayName = LabelHelper.CreateSingleLanguageLabel(item.Text, request.Lcid);
            requests.Add(new UpdateAttributeRequest
            {
                EntityName = entityLogicalName,
                Attribute = attribute,
                MergeLabels = true
            });
        }

        foreach (var item in request.OptionSetValues)
        {
            requests.Add(BuildUpdateOptionValueRequest(item, request.Lcid));
        }

        var globalOptionSetNames = request.OptionSetValues
            .Where(v => v.OptionSetName is not null)
            .Select(v => v.OptionSetName!)
            .Distinct()
            .ToList();

        ApplyFormLabelChanges(serviceClient, request.FormLabels, request.Lcid, requests);

        var errors = ExecuteBatch(serviceClient, requests);

        PublishEntityAndOptionSets(serviceClient, entityLogicalName, globalOptionSetNames);

        return new SaveTranslationsResultDto
        {
            Success = errors.Count == 0,
            PublishedAtUtc = DateTime.UtcNow,
            Errors = errors
        };
    }

    /// <inheritdoc />
    public SaveTranslationsResultDto SaveGlobalOptionSetTranslations(ServiceClient serviceClient, string optionSetName, int lcid, List<OptionSetValueSaveItem> items)
    {
        var requests = new OrganizationRequestCollection();
        foreach (var item in items)
        {
            requests.Add(BuildUpdateOptionValueRequest(item, lcid));
        }

        var errors = ExecuteBatch(serviceClient, requests);
        PublishEntityAndOptionSets(serviceClient, entityLogicalName: null, optionSetNames: [optionSetName]);

        return new SaveTranslationsResultDto
        {
            Success = errors.Count == 0,
            PublishedAtUtc = DateTime.UtcNow,
            Errors = errors
        };
    }

    /// <summary>
    /// Loads the current FormXml for each form referenced in <paramref name="formLabelChanges"/>, applies
    /// every change for that form in-memory and appends the resulting <see cref="UpdateRequest"/> to
    /// <paramref name="requests"/>.
    /// </summary>
    private void ApplyFormLabelChanges(ServiceClient serviceClient, List<FormLabelSaveItem> formLabelChanges, int lcid, OrganizationRequestCollection requests)
    {
        foreach (var formGroup in formLabelChanges.GroupBy(c => c.FormId))
        {
            var form = serviceClient.Retrieve("systemform", formGroup.Key, new ColumnSet("formxml"));
            var formXml = form.GetAttributeValue<string>("formxml") ?? string.Empty;

            foreach (var change in formGroup)
            {
                formXml = _formXmlLabelService.ApplyLabel(formXml, change.ObjectId, lcid, change.Text);
            }

            requests.Add(new UpdateRequest
            {
                Target = new Entity("systemform", formGroup.Key) { ["formxml"] = formXml }
            });
        }
    }

    /// <summary>
    /// Executes the given requests as a single <see cref="ExecuteMultipleRequest"/>, collecting a human
    /// readable error message for every request that failed. Errors do not stop the remaining requests
    /// from being processed.
    /// </summary>
    private static List<string> ExecuteBatch(ServiceClient serviceClient, OrganizationRequestCollection requests)
    {
        var errors = new List<string>();
        if (requests.Count == 0)
        {
            return errors;
        }

        var executeMultiple = new ExecuteMultipleRequest
        {
            Requests = requests,
            Settings = new ExecuteMultipleSettings { ContinueOnError = true, ReturnResponses = true }
        };

        var response = (ExecuteMultipleResponse)serviceClient.Execute(executeMultiple);
        foreach (var item in response.Responses.Where(r => r.Fault is not null))
        {
            errors.Add(item.Fault.Message);
        }

        return errors;
    }

    /// <summary>
    /// Calls <see cref="PublishXmlRequest"/> to publish the given table and/or global option sets.
    /// </summary>
    private static void PublishEntityAndOptionSets(ServiceClient serviceClient, string? entityLogicalName, IReadOnlyCollection<string> optionSetNames)
    {
        var entitiesXml = entityLogicalName is null ? string.Empty : $"<entities><entity>{entityLogicalName}</entity></entities>";
        var optionSetsXml = optionSetNames.Count == 0
            ? string.Empty
            : $"<optionsets>{string.Concat(optionSetNames.Select(n => $"<optionset>{n}</optionset>"))}</optionsets>";

        if (entitiesXml.Length == 0 && optionSetsXml.Length == 0)
        {
            return;
        }

        serviceClient.Execute(new PublishXmlRequest
        {
            ParameterXml = $"<importexportxml>{entitiesXml}{optionSetsXml}</importexportxml>"
        });
    }

    private static UpdateOptionValueRequest BuildUpdateOptionValueRequest(OptionSetValueSaveItem item, int lcid) => new()
    {
        OptionSetName = item.OptionSetName,
        EntityLogicalName = item.EntityLogicalName,
        AttributeLogicalName = item.AttributeLogicalName,
        Value = item.OptionValue,
        Label = LabelHelper.CreateSingleLanguageLabel(item.Text, lcid),
        MergeLabels = true
    };

    private static EntityMetadata RetrieveEntityMetadata(ServiceClient serviceClient, string entityLogicalName)
    {
        var request = new RetrieveEntityRequest
        {
            LogicalName = entityLogicalName,
            EntityFilters = EntityFilters.Attributes,
            RetrieveAsIfPublished = false
        };

        var response = (RetrieveEntityResponse)serviceClient.Execute(request);
        return response.EntityMetadata;
    }

    private static OptionSetMetadata RetrieveGlobalOptionSet(ServiceClient serviceClient, string optionSetName)
    {
        var request = new RetrieveOptionSetRequest { Name = optionSetName };
        var response = (RetrieveOptionSetResponse)serviceClient.Execute(request);
        return (OptionSetMetadata)response.OptionSetMetadata;
    }

    private static IEnumerable<OptionMetadata> GetLocalOptions(AttributeMetadata attribute)
    {
        var optionSet = attribute switch
        {
            PicklistAttributeMetadata picklist => picklist.OptionSet,
            MultiSelectPicklistAttributeMetadata multiSelect => multiSelect.OptionSet,
            StateAttributeMetadata state => state.OptionSet,
            StatusAttributeMetadata status => status.OptionSet,
            _ => null
        };

        if (optionSet is null || optionSet.IsGlobal == true)
        {
            return [];
        }

        return GetOptions(optionSet);
    }

    private static IEnumerable<OptionMetadata> GetOptions(OptionSetMetadataBase optionSet) =>
        optionSet is OptionSetMetadata os ? os.Options : [];

    private List<Entity> RetrieveForms(ServiceClient serviceClient, string entityLogicalName)
    {
        var query = new QueryExpression("systemform")
        {
            ColumnSet = new ColumnSet("formid", "name", "formxml"),
            Criteria = new FilterExpression()
        };
        query.Criteria.AddCondition("objecttypecode", ConditionOperator.Equal, entityLogicalName);

        return serviceClient.RetrieveMultiple(query).Entities.ToList();
    }
}
