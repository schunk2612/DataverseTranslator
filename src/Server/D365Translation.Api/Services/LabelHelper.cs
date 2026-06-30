using Microsoft.Xrm.Sdk;

namespace D365Translation.Api.Services;

/// <summary>
/// Helper methods for reading and writing <see cref="Label"/> values for a specific language.
/// </summary>
public static class LabelHelper
{
    /// <summary>
    /// Returns the localized text of <paramref name="label"/> for the given LCID, or an empty string
    /// if no localized label exists for that language.
    /// </summary>
    public static string GetText(Label? label, int lcid)
    {
        var localized = label?.LocalizedLabels.FirstOrDefault(l => l.LanguageCode == lcid);
        return localized?.Label ?? string.Empty;
    }

    /// <summary>
    /// Returns the localized text of <paramref name="label"/> for the organization's base language,
    /// falling back to the user-localized label if no label exists for that exact LCID.
    /// </summary>
    public static string GetDefaultText(Label? label, int baseLcid)
    {
        var text = GetText(label, baseLcid);
        return string.IsNullOrEmpty(text) ? label?.UserLocalizedLabel?.Label ?? string.Empty : text;
    }

    /// <summary>
    /// Creates a new <see cref="Label"/> containing a single <see cref="LocalizedLabel"/> for the given
    /// LCID and text, suitable for use with <c>MergeLabels = true</c> update requests.
    /// </summary>
    public static Label CreateSingleLanguageLabel(string text, int lcid) => new(text, lcid);
}
