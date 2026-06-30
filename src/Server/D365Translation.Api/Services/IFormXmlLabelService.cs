namespace D365Translation.Api.Services;

/// <summary>
/// The kind of FormXml element a <see cref="FormXmlLabel"/> was extracted from.
/// </summary>
public enum FormXmlLabelElementType
{
    /// <summary>A form tab label.</summary>
    Tab,

    /// <summary>A form section label.</summary>
    Section,

    /// <summary>A field/cell label override on a form.</summary>
    Cell
}

/// <summary>
/// A single translatable label found inside a form's FormXml.
/// </summary>
/// <param name="ElementType">Whether this label belongs to a tab, section, or cell.</param>
/// <param name="ObjectId">Stable identifier of the owning element within the FormXml.</param>
/// <param name="Name">A human readable identifier (the element's <c>name</c>/<c>datafieldname</c> attribute, or <paramref name="ObjectId"/> as fallback).</param>
/// <param name="LabelsByLcid">The label text per LCID, as found in the element's <c>&lt;labels&gt;</c> node.</param>
public sealed record FormXmlLabel(
    FormXmlLabelElementType ElementType,
    string ObjectId,
    string Name,
    IReadOnlyDictionary<int, string> LabelsByLcid);

/// <summary>
/// Parses and updates the translatable tab, section and field/cell labels embedded in a form's FormXml.
/// </summary>
public interface IFormXmlLabelService
{
    /// <summary>
    /// Extracts all translatable tab, section and cell labels from the given FormXml.
    /// </summary>
    IReadOnlyList<FormXmlLabel> ExtractLabels(string formXml);

    /// <summary>
    /// Returns a copy of <paramref name="formXml"/> with the label text for <paramref name="objectId"/>
    /// and <paramref name="lcid"/> set to <paramref name="text"/>, creating the label entry if it does
    /// not yet exist. Has no effect if no tab/section/cell with <paramref name="objectId"/> is found.
    /// </summary>
    string ApplyLabel(string formXml, string objectId, int lcid, string text);
}
