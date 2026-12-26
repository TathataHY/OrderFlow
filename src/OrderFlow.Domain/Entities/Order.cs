using OrderFlow.Domain.Enums;
using OrderFlow.Domain.Exceptions;

namespace OrderFlow.Domain.Entities;

/// <summary>
/// Aggregate root for a customer order. Adding an item decreases the
/// product stock, so stock rules are enforced in one place.
/// </summary>
public class Order
{
    private readonly List<OrderItem> _items = new();

    public int Id { get; private set; }
    public string CustomerName { get; private set; } = string.Empty;

    /// <summary>Optional link to a registered <see cref="Customer"/>. Null for walk-in / free-text orders.</summary>
    public int? CustomerId { get; private set; }

    public DateTime CreatedAtUtc { get; private set; }
    public OrderStatus Status { get; private set; }

    public IReadOnlyCollection<OrderItem> Items => _items.AsReadOnly();
    public decimal Total => _items.Sum(i => i.Subtotal);

    // EF Core
    private Order() { }

    public Order(string customerName, int? customerId = null)
    {
        if (string.IsNullOrWhiteSpace(customerName))
            throw new DomainException("Customer name is required.");

        CustomerName = customerName.Trim();
        CustomerId = customerId;
        CreatedAtUtc = DateTime.UtcNow;
        Status = OrderStatus.Pending;
    }

    public void AddItem(Product product, int quantity)
    {
        if (Status != OrderStatus.Pending)
            throw new DomainException("Cannot modify a non-pending order.");

        // Enforces the stock invariant; throws if not enough stock.
        product.DecreaseStock(quantity);
        _items.Add(new OrderItem(product, quantity));
    }

    public void Confirm()
    {
        if (_items.Count == 0)
            throw new DomainException("Cannot confirm an order with no items.");

        Status = OrderStatus.Confirmed;
    }

    /// <summary>
    /// Advances a confirmed order to shipped.
    /// </summary>
    public void Ship()
    {
        if (Status == OrderStatus.Cancelled)
            throw new DomainException("Cannot ship a cancelled order.");
        if (Status != OrderStatus.Confirmed)
            throw new DomainException("Only confirmed orders can be shipped.");

        Status = OrderStatus.Shipped;
    }

    /// <summary>
    /// Advances a shipped order to delivered (called when its shipment arrives).
    /// </summary>
    public void MarkDelivered()
    {
        if (Status != OrderStatus.Shipped)
            throw new DomainException("Only shipped orders can be delivered.");

        Status = OrderStatus.Delivered;
    }

    /// <summary>
    /// Marks the order as cancelled. Stock restoration for the order's items
    /// is performed by the application layer, which has access to the products.
    /// </summary>
    public void Cancel()
    {
        if (Status == OrderStatus.Cancelled)
            throw new DomainException("Order is already cancelled.");
        if (Status is OrderStatus.Shipped or OrderStatus.Delivered)
            throw new DomainException("Cannot cancel an order that has already shipped.");

        Status = OrderStatus.Cancelled;
    }
}
