namespace D365Translation.Api.Models.Dto;

/// <summary>
/// A language pack installed and enabled in the connected Dataverse organization.
/// </summary>
public sealed class LanguageDto
{
    /// <summary>
    /// The Microsoft locale ID (LCID) of the language, e.g. <c>1031</c> for German.
    /// </summary>
    public required int Lcid { get; set; }

    /// <summary>
    /// A human readable display name for the language, derived from <see cref="System.Globalization.CultureInfo"/>.
    /// </summary>
    public required string DisplayName { get; set; }

    /// <summary>
    /// <see langword="true"/> if this is the organization's base/default language. The base language
    /// cannot be selected as a translation target.
    /// </summary>
    public bool IsDefault { get; set; }
}

/// <summary>
/// A table (entity) available for translation, shown in the left-hand explorer tree.
/// </summary>
public sealed class TableListItemDto
{
    /// <summary>
    /// The schema/logical name of the table, e.g. <c>account</c>.
    /// </summary>
    public required string LogicalName { get; set; }

    /// <summary>
    /// The display name of the table in the organization's base language.
    /// </summary>
    public required string DisplayName { get; set; }

    /// <summary>
    /// <see langword="true"/> if this is a custom table.
    /// </summary>
    public bool IsCustomEntity { get; set; }
}

/// <summary>
/// A global option set (choice) available for translation, shown in the left-hand explorer tree.
/// </summary>
public sealed class OptionSetListItemDto
{
    /// <summary>
    /// The unique name of the global option set.
    /// </summary>
    public required string Name { get; set; }

    /// <summary>
    /// The display name of the option set in the organization's base language.
    /// </summary>
    public required string DisplayName { get; set; }
}
