namespace D365Translation.Api.Services.Exceptions;

/// <summary>
/// Thrown when one or more translation changes could not be saved or published to Dataverse.
/// </summary>
public sealed class TranslationSaveException : Exception
{
    /// <summary>
    /// The individual error messages collected while applying the changes.
    /// </summary>
    public IReadOnlyList<string> Errors { get; }

    /// <summary>
    /// Creates a new <see cref="TranslationSaveException"/> carrying one or more individual error messages.
    /// </summary>
    public TranslationSaveException(IReadOnlyList<string> errors)
        : base("One or more translation changes could not be saved: " + string.Join("; ", errors))
    {
        Errors = errors;
    }
}
