using OrderFlow.Domain.Entities;
using OrderFlow.Domain.Exceptions;
using Xunit;

namespace OrderFlow.UnitTests.Domain;

public class ProductTests
{
    [Fact]
    public void Update_ChangesFields()
    {
        var product = new Product("Mouse", "SKU-1", 10m, 5);

        product.Update("Gaming Mouse", "SKU-9", 25m, 12);

        Assert.Equal("Gaming Mouse", product.Name);
        Assert.Equal("SKU-9", product.Sku);
        Assert.Equal(25m, product.Price);
        Assert.Equal(12, product.StockQuantity);
    }

    [Theory]
    [InlineData("", "SKU", 10, 1)]
    [InlineData("Name", "", 10, 1)]
    [InlineData("Name", "SKU", -1, 1)]
    [InlineData("Name", "SKU", 10, -1)]
    public void Update_WithInvalidData_Throws(string name, string sku, decimal price, int stock)
    {
        var product = new Product("Mouse", "SKU-1", 10m, 5);

        Assert.Throws<DomainException>(() => product.Update(name, sku, price, stock));
    }
}
