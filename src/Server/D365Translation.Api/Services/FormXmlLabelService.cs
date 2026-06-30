using System.Globalization;
using System.Xml.Linq;

namespace D365Translation.Api.Services;

/// <summary>
/// <see cref="IFormXmlLabelService"/> implementation based on <see cref="System.Xml.Linq"/>.
/// </summary>
/// <remarks>
/// FormXml represents tabs as <c>form/tabs/tab</c>, sections as
/// <c>form/tabs/tab/columns/column/sections/section</c> and field label overrides as
/// <c>.../section/rows/row/cell</c> elements. Each of these elements may carry a <c>&lt;labels&gt;</c>
/// child containing one <c>&lt;label description="..." languagecode="..." /&gt;</c> per language. Cells
/// without an own <c>&lt;labels&gt;</c> node inherit the bound column's default display name and are
/// not translatable here. The exact shape can differ slightly between form types and Dataverse
/// versions, so parsing is defensive: missing nodes are skipped instead of throwing.
/// </remarks>
public sealed class FormXmlLabelService : IFormXmlLabelService
{
    /// <inheritdoc />
    public IReadOnlyList<FormXmlLabel> ExtractLabels(string formXml)
    {
        var labels = new List<FormXmlLabel>();
        if (string.IsNullOrWhiteSpace(formXml))
        {
            return labels;
        }

        XDocument document;
        try
        {
            document = XDocument.Parse(formXml);
        }
        catch (System.Xml.XmlException)
        {
            return labels;
        }

        var root = document.Root;
        if (root is null)
        {
            return labels;
        }

        foreach (var tab in root.Descendants("tab"))
        {
            TryAddLabel(labels, tab, FormXmlLabelElementType.Tab, NameFromAttribute(tab, "name"));
        }

        foreach (var section in root.Descendants("section"))
        {
            TryAddLabel(labels, section, FormXmlLabelElementType.Section, NameFromAttribute(section, "name"));
        }

        foreach (var cell in root.Descendants("cell"))
        {
            var control = cell.Element("control");
            var name = control?.Attribute("datafieldname")?.Value ?? NameFromAttribute(cell, "id");
            TryAddLabel(labels, cell, FormXmlLabelElementType.Cell, name);
        }

        return labels;
    }

    /// <inheritdoc />
    public string ApplyLabel(string formXml, string objectId, int lcid, string text)
    {
        if (string.IsNullOrWhiteSpace(formXml))
        {
            return formXml;
        }

        XDocument document;
        try
        {
            document = XDocument.Parse(formXml);
        }
        catch (System.Xml.XmlException)
        {
            return formXml;
        }

        var root = document.Root;
        if (root is null)
        {
            return formXml;
        }

        var target = root.Descendants()
            .Where(e => e.Name.LocalName is "tab" or "section" or "cell")
            .FirstOrDefault(e => string.Equals(e.Attribute("id")?.Value, objectId, StringComparison.OrdinalIgnoreCase));

        if (target is null)
        {
            return formXml;
        }

        var labelsElement = target.Element("labels");
        if (labelsElement is null)
        {
            labelsElement = new XElement("labels");
            target.AddFirst(labelsElement);
        }

        var languageCodeString = lcid.ToString(CultureInfo.InvariantCulture);
        var labelElement = labelsElement.Elements("label")
            .FirstOrDefault(l => l.Attribute("languagecode")?.Value == languageCodeString);

        if (labelElement is null)
        {
            labelElement = new XElement("label",
                new XAttribute("description", text),
                new XAttribute("languagecode", languageCodeString));
            labelsElement.Add(labelElement);
        }
        else
        {
            labelElement.SetAttributeValue("description", text);
        }

        return document.ToString(SaveOptions.DisableFormatting);
    }

    /// <summary>
    /// Reads the labels of <paramref name="element"/> and, if any were found, adds a
    /// <see cref="FormXmlLabel"/> to <paramref name="labels"/>.
    /// </summary>
    private static void TryAddLabel(List<FormXmlLabel> labels, XElement element, FormXmlLabelElementType elementType, string name)
    {
        var objectId = element.Attribute("id")?.Value;
        if (string.IsNullOrEmpty(objectId))
        {
            return;
        }

        var labelsByLcid = element.Element("labels")?
            .Elements("label")
            .Where(l => l.Attribute("languagecode") is not null && l.Attribute("description") is not null)
            .GroupBy(l => l.Attribute("languagecode")!.Value)
            .ToDictionary(
                g => int.Parse(g.Key, CultureInfo.InvariantCulture),
                g => g.First().Attribute("description")!.Value);

        if (labelsByLcid is null || labelsByLcid.Count == 0)
        {
            return;
        }

        labels.Add(new FormXmlLabel(elementType, objectId, name, labelsByLcid));
    }

    private static string NameFromAttribute(XElement element, string attributeName) =>
        element.Attribute(attributeName)?.Value ?? element.Attribute("id")?.Value ?? string.Empty;
}
