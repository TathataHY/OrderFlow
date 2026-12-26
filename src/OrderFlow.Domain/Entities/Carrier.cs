using OrderFlow.Domain.Exceptions;

namespace OrderFlow.Domain.Entities;

/// <summary>
/// A transport/logistics company that delivers orders. Shipments are handed to
/// a carrier; the brand color lets the UI show the partner as a badge.
/// </summary>
public class Carrier
{
    public int Id { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string Code { get; private set; } = string.Empty;
    public string Color { get; private set; } = "#64748b";
    public DateTime CreatedAtUtc { get; private set; }

    // EF Core
    private Carrier() { }

    public Carrier(string name, string code, string? color = null)
    {
        Rename(name);
        SetCode(code);
        SetColor(color);
        CreatedAtUtc = DateTime.UtcNow;
    }

    public void Rename(string name)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new DomainException("Carrier name is required.");
        Name = name.Trim();
    }

    public void SetCode(string code)
    {
        if (string.IsNullOrWhiteSpace(code))
            throw new DomainException("Carrier code is required.");
        Code = code.Trim().ToUpperInvariant();
    }

    public void SetColor(string? color)
    {
        Color = string.IsNullOrWhiteSpace(color) ? "#64748b" : color.Trim();
    }
}
