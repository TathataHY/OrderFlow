using OrderFlow.Domain.Entities;
using OrderFlow.Domain.Enums;
using OrderFlow.Domain.Exceptions;
using Xunit;

namespace OrderFlow.UnitTests.Domain;

public class OrderTests
{
    [Fact]
    public void AddItem_DecreasesProductStock_AndComputesTotal()
    {
        var product = new Product("Mouse", "SKU-1", 10m, 5);
        var order = new Order("Alice");

        order.AddItem(product, 2);

        Assert.Equal(3, product.StockQuantity);
        Assert.Equal(20m, order.Total);
        Assert.Single(order.Items);
    }

    [Fact]
    public void AddItem_WithQuantityOverStock_Throws_AndKeepsStock()
    {
        var product = new Product("Mouse", "SKU-1", 10m, 1);
        var order = new Order("Alice");

        var ex = Assert.Throws<DomainException>(() => order.AddItem(product, 2));

        Assert.Contains("Insufficient stock", ex.Message);
        Assert.Equal(1, product.StockQuantity);
    }

    [Fact]
    public void Confirm_WithoutItems_Throws()
    {
        var order = new Order("Alice");

        Assert.Throws<DomainException>(() => order.Confirm());
    }

    [Fact]
    public void Confirm_WithItems_SetsStatusConfirmed()
    {
        var product = new Product("Mouse", "SKU-1", 10m, 5);
        var order = new Order("Alice");
        order.AddItem(product, 1);

        order.Confirm();

        Assert.Equal(OrderStatus.Confirmed, order.Status);
    }

    [Fact]
    public void Cancel_SetsStatusCancelled()
    {
        var product = new Product("Mouse", "SKU-1", 10m, 5);
        var order = new Order("Alice");
        order.AddItem(product, 1);
        order.Confirm();

        order.Cancel();

        Assert.Equal(OrderStatus.Cancelled, order.Status);
    }

    [Fact]
    public void Cancel_WhenAlreadyCancelled_Throws()
    {
        var product = new Product("Mouse", "SKU-1", 10m, 5);
        var order = new Order("Alice");
        order.AddItem(product, 1);
        order.Cancel();

        Assert.Throws<DomainException>(() => order.Cancel());
    }

    [Fact]
    public void Ship_FromConfirmed_SetsStatusShipped()
    {
        var product = new Product("Mouse", "SKU-1", 10m, 5);
        var order = new Order("Alice");
        order.AddItem(product, 1);
        order.Confirm();

        order.Ship();

        Assert.Equal(OrderStatus.Shipped, order.Status);
    }

    [Fact]
    public void Ship_WhenNotConfirmed_Throws()
    {
        var product = new Product("Mouse", "SKU-1", 10m, 5);
        var order = new Order("Alice");
        order.AddItem(product, 1);
        // still Pending (not confirmed)

        Assert.Throws<DomainException>(() => order.Ship());
    }

    [Fact]
    public void Cancel_WhenShipped_Throws()
    {
        var product = new Product("Mouse", "SKU-1", 10m, 5);
        var order = new Order("Alice");
        order.AddItem(product, 1);
        order.Confirm();
        order.Ship();

        Assert.Throws<DomainException>(() => order.Cancel());
    }

    [Theory]
    [InlineData("", "SKU", 10, 1)]
    [InlineData("Name", "", 10, 1)]
    [InlineData("Name", "SKU", -1, 1)]
    [InlineData("Name", "SKU", 10, -1)]
    public void CreateProduct_WithInvalidData_Throws(string name, string sku, decimal price, int stock)
    {
        Assert.Throws<DomainException>(() => new Product(name, sku, price, stock));
    }
}
