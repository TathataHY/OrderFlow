namespace OrderFlow.Domain.Exceptions;

/// <summary>
/// Raised when a business/domain invariant is violated.
/// </summary>
public class DomainException : Exception
{
    public DomainException(string message) : base(message) { }
}
