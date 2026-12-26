using OrderFlow.Domain.Exceptions;

namespace OrderFlow.Domain.Entities;

/// <summary>
/// A line inside an order. Captures the product price at purchase time.
/// </summary>
public class OrderItem
{
    public int Id { get; private set; }
    public int ProductId { get; private set; }
    public string ProductName { get; private set; } = string.Empty;
    public decimal UnitPrice { get; private set; }
    public int Quantity { get; private set; }
    public decimal Subtotal => UnitPrice * Quantity;

    // EF Core
    private OrderItem() { }

    public OrderItem(Product product, int quantity)
    {
        if (product is null)
            throw new DomainException("Product is required.");
        if (quantity <= 0)
            throw new DomainException("Quantity must be greater than zero.");

        ProductId = product.Id;
        ProductName = product.Name;
        UnitPrice = product.Price;
        Quantity = quantity;
    }
}
