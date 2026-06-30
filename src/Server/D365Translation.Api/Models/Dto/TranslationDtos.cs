namespace D365Translation.Api.Models.Dto;

/// <summary>
/// A single translatable column (attribute) display name.
/// </summary>
public sealed class ColumnTranslationItemDto
{
    /// <summary>
    /// The schema/logical name of the column.
    /// </summary>
    public required string LogicalName { get; set; }

    /// <summary>
    /// The display name in the organization's base language.
    /// </summary>
    public required string DefaultLabel { get; set; }

    /// <summary>
    /// The display name in the selected target language, or an empty string if not yet translated.
    /// </summary>
    public required string TranslatedLabel { get; set; }
}

/// <summary>
/// A single translatable label found inside a form's FormXml (tab, section or field/cell label override).
/// </summary>
public sealed class FormLabelTranslationItemDto
{
    /// <summary>
    /// The unique identifier of the form (<c>systemform</c> record) this label belongs to.
    /// </summary>
    public required Guid FormId { get; set; }

    /// <summary>
    /// The display name of the form this label belongs to, shown for context/grouping in the UI.
    /// </summary>
    public required string FormName { get; set; }

    /// <summary>
    /// Identifier of the label node within the FormXml (the tab/section/cell <c>id</c> attribute, or a
    /// generated stable fallback). Used together with <see cref="FormId"/> to apply changes back.
    /// </summary>
    public required string ObjectId { get; set; }

    /// <summary>
    /// A human readable identifier shown in the "Logical name" column of the grid, e.g. the bound
    /// column's logical name for a field label, or the tab/section's internal name.
    /// </summary>
    public required string LogicalName { get; set; }

    /// <summary>
    /// The label text in the organization's base language.
    /// </summary>
    public required string DefaultLabel { get; set; }

    /// <summary>
    /// The label text in the selected target language, or an empty string if not yet translated.
    /// </summary>
    public required string TranslatedLabel { get; set; }
}

/// <summary>
/// A single translatable option (choice) value label, belonging either to a global option set or to a
/// table-local (non-global) picklist/state/status column.
/// </summary>
public sealed class OptionSetValueTranslationItemDto
{
    /// <summary>
    /// Name of the global option set this value belongs to, or <see langword="null"/> for a local option set.
    /// </summary>
    public string? OptionSetName { get; set; }

    /// <summary>
    /// Logical name of the table the local option set's column belongs to, or <see langword="null"/> for a global option set.
    /// </summary>
    public string? EntityLogicalName { get; set; }

    /// <summary>
    /// Logical name of the local option set's column, or <see langword="null"/> for a global option set.
    /// </summary>
    public string? AttributeLogicalName { get; set; }

    /// <summary>
    /// The underlying integer value of the choice option.
    /// </summary>
    public required int OptionValue { get; set; }

    /// <summary>
    /// The option's label in the organization's base language.
    /// </summary>
    public required string DefaultLabel { get; set; }

    /// <summary>
    /// The option's label in the selected target language, or an empty string if not yet translated.
    /// </summary>
    public required string TranslatedLabel { get; set; }
}

/// <summary>
/// The complete set of translatable items for a selected table (or, when only option sets were
/// requested, just <see cref="OptionSetValues"/>), grouped by UI category.
/// </summary>
public sealed class TranslationSetDto
{
    /// <summary>
    /// Logical name of the table this translation set was loaded for, or <see langword="null"/> when
    /// only a single global option set was requested.
    /// </summary>
    public string? EntityLogicalName { get; set; }

    /// <summary>
    /// Translatable column (attribute) display names.
    /// </summary>
    public List<ColumnTranslationItemDto> Columns { get; set; } = [];

    /// <summary>
    /// Translatable form tab labels.
    /// </summary>
    public List<FormLabelTranslationItemDto> Forms { get; set; } = [];

    /// <summary>
    /// Translatable form section labels.
    /// </summary>
    public List<FormLabelTranslationItemDto> Sections { get; set; } = [];

    /// <summary>
    /// Translatable form field (cell) label overrides.
    /// </summary>
    public List<FormLabelTranslationItemDto> FormColumns { get; set; } = [];

    /// <summary>
    /// Translatable option (choice) values, either from the table's local option sets or from a
    /// directly requested global option set.
    /// </summary>
    public List<OptionSetValueTranslationItemDto> OptionSetValues { get; set; } = [];
}

/// <summary>
/// A changed column translation to be persisted.
/// </summary>
public sealed class ColumnTranslationSaveItem
{
    /// <summary>
    /// The schema/logical name of the column being updated.
    /// </summary>
    public required string LogicalName { get; set; }

    /// <summary>
    /// The new translated text.
    /// </summary>
    public required string Text { get; set; }
}

/// <summary>
/// A changed form label (tab, section or field/cell) translation to be persisted.
/// </summary>
public sealed class FormLabelSaveItem
{
    /// <summary>
    /// The form the label belongs to.
    /// </summary>
    public required Guid FormId { get; set; }

    /// <summary>
    /// The label node identifier within the form's FormXml, as returned by the corresponding
    /// <see cref="FormLabelTranslationItemDto.ObjectId"/>.
    /// </summary>
    public required string ObjectId { get; set; }

    /// <summary>
    /// The new translated text.
    /// </summary>
    public required string Text { get; set; }
}

/// <summary>
/// A changed option (choice) value translation to be persisted.
/// </summary>
public sealed class OptionSetValueSaveItem
{
    /// <summary>
    /// Name of the global option set this value belongs to, or <see langword="null"/> for a local option set.
    /// </summary>
    public string? OptionSetName { get; set; }

    /// <summary>
    /// Logical name of the table the local option set's column belongs to, or <see langword="null"/> for a global option set.
    /// </summary>
    public string? EntityLogicalName { get; set; }

    /// <summary>
    /// Logical name of the local option set's column, or <see langword="null"/> for a global option set.
    /// </summary>
    public string? AttributeLogicalName { get; set; }

    /// <summary>
    /// The underlying integer value of the choice option being updated.
    /// </summary>
    public required int OptionValue { get; set; }

    /// <summary>
    /// The new translated text.
    /// </summary>
    public required string Text { get; set; }
}

/// <summary>
/// Request body for <c>POST /api/translations/{logicalName}/save-and-publish</c>. Only changed items
/// need to be included.
/// </summary>
public sealed class SaveTranslationsRequest
{
    /// <summary>
    /// LCID of the target language the changes were made in.
    /// </summary>
    public required int Lcid { get; set; }

    /// <summary>
    /// Changed column translations.
    /// </summary>
    public List<ColumnTranslationSaveItem> Columns { get; set; } = [];

    /// <summary>
    /// Changed form tab/section/field label translations.
    /// </summary>
    public List<FormLabelSaveItem> FormLabels { get; set; } = [];

    /// <summary>
    /// Changed option (choice) value translations.
    /// </summary>
    public List<OptionSetValueSaveItem> OptionSetValues { get; set; } = [];
}

/// <summary>
/// Result of a save-and-publish operation.
/// </summary>
public sealed class SaveTranslationsResultDto
{
    /// <summary>
    /// <see langword="true"/> if all changes were saved and the table was published without errors.
    /// </summary>
    public required bool Success { get; set; }

    /// <summary>
    /// UTC timestamp of when the publish completed.
    /// </summary>
    public DateTime? PublishedAtUtc { get; set; }

    /// <summary>
    /// Human readable error messages, if any individual change failed to save.
    /// </summary>
    public List<string> Errors { get; set; } = [];
}
