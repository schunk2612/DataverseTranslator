namespace D365Translation.Api.Services.Exceptions;

/// <summary>
/// Thrown when a Dataverse connection cannot be established, or when an operation references a
/// session that does not exist (anymore).
/// </summary>
public sealed class DataverseConnectionException : Exception
{
    /// <summary>
    /// Creates a new <see cref="DataverseConnectionException"/> with the given message.
    /// </summary>
    public DataverseConnectionException(string message) : base(message)
    {
    }

    /// <summary>
    /// Creates a new <see cref="DataverseConnectionException"/> with the given message and inner exception.
    /// </summary>
    public DataverseConnectionException(string message, Exception innerException) : base(message, innerException)
    {
    }
}
