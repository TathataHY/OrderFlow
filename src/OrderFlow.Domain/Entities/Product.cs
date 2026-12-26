using OrderFlow.Domain.Exceptions;

namespace OrderFlow.Domain.Entities;

/// <summary>
/// A product that can be sold and kept in stock.
/// Encapsulates its own invariants (no negative price/stock, safe stock moves).
/// </summary>
public class Product
{
    public int Id { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string Sku { get; private set; } = string.Empty;
    public decimal Price { get; private set; }
    public int StockQuantity { get; private set; }

    // EF Core
    private Product() { }

    public Product(string name, string sku, decimal price, int stockQuantity)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new DomainException("Product name is required.");
        if (string.IsNullOrWhiteSpace(sku))
            throw new DomainException("Product SKU is required.");
        if (price < 0)
            throw new DomainException("Price cannot be negative.");
        if (stockQuantity < 0)
            throw new DomainException("Stock cannot be negative.");

        Name = name;
        Sku = sku;
        Price = price;
        StockQuantity = stockQuantity;
    }

    /// <summary>
    /// Updates the product's descriptive fields and stock level,
    /// enforcing the same invariants as creation.
    /// </summary>
    public void Update(string name, string sku, decimal price, int stockQuantity)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new DomainException("Product name is required.");
        if (string.IsNullOrWhiteSpace(sku))
            throw new DomainException("Product SKU is required.");
        if (price < 0)
            throw new DomainException("Price cannot be negative.");
        if (stockQuantity < 0)
            throw new DomainException("Stock cannot be negative.");

        Name = name;
        Sku = sku;
        Price = price;
        StockQuantity = stockQuantity;
    }

    public void DecreaseStock(int quantity)
    {
        if (quantity <= 0)
            throw new DomainException("Quantity must be greater than zero.");
        if (quantity > StockQuantity)
            throw new DomainException(
                $"Insufficient stock for '{Name}'. Available: {StockQuantity}, requested: {quantity}.");

        StockQuantity -= quantity;
    }

    public void IncreaseStock(int quantity)
    {
        if (quantity <= 0)
            throw new DomainException("Quantity must be greater than zero.");

        StockQuantity += quantity;
    }
}
