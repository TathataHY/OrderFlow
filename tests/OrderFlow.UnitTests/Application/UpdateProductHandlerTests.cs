using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Products.Commands;
using OrderFlow.Domain.Entities;
using OrderFlow.Domain.Exceptions;
using OrderFlow.Infrastructure.Persistence;
using Xunit;

namespace OrderFlow.UnitTests.Application;

public class UpdateProductHandlerTests
{
    private static AppDbContext NewInMemoryDb()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        return new AppDbContext(options);
    }

    [Fact]
    public async Task Handle_UpdatesProduct()
    {
        await using var db = NewInMemoryDb();
        var product = new Product("Keyboard", "SKU-K", 50m, 10);
        db.Products.Add(product);
        await db.SaveChangesAsync();

        var result = await new UpdateProductHandler(db).Handle(
            new UpdateProductCommand(product.Id, "Keyboard Pro", "SKU-K2", 65m, 20),
            CancellationToken.None);

        Assert.Equal("Keyboard Pro", result.Name);
        Assert.Equal("SKU-K2", result.Sku);
        Assert.Equal(65m, result.Price);
        Assert.Equal(20, result.StockQuantity);
    }

    [Fact]
    public async Task Handle_WithUnknownProduct_Throws()
    {
        await using var db = NewInMemoryDb();

        await Assert.ThrowsAsync<DomainException>(() =>
            new UpdateProductHandler(db).Handle(
                new UpdateProductCommand(999, "X", "SKU-X", 1m, 1), CancellationToken.None));
    }
}
