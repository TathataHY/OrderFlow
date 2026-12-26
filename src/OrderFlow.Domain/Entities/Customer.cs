using OrderFlow.Domain.Exceptions;

namespace OrderFlow.Domain.Entities;

/// <summary>
/// A customer that orders can be placed for. Orders keep a denormalized
/// snapshot of the name (see <see cref="Order.CustomerName"/>) and an
/// optional foreign key back to the customer they belong to.
/// </summary>
public class Customer
{
    public int Id { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string? Email { get; private set; }
    public string? Phone { get; private set; }
    public DateTime CreatedAtUtc { get; private set; }

    // EF Core
    private Customer() { }

    public Customer(string name, string? email = null, string? phone = null)
    {
        Rename(name);
        SetContact(email, phone);
        CreatedAtUtc = DateTime.UtcNow;
    }

    public void Rename(string name)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new DomainException("Customer name is required.");
        Name = name.Trim();
    }

    public void SetContact(string? email, string? phone)
    {
        Email = string.IsNullOrWhiteSpace(email) ? null : email.Trim();
        Phone = string.IsNullOrWhiteSpace(phone) ? null : phone.Trim();
    }
}
