using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Orders.Commands;
using OrderFlow.Domain.Entities;
using OrderFlow.Domain.Exceptions;
using OrderFlow.Infrastructure.Persistence;
using Xunit;

namespace OrderFlow.UnitTests.Application;

public class CancelOrderHandlerTests
{
    private static AppDbContext NewInMemoryDb()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        return new AppDbContext(options);
    }

    [Fact]
    public async Task Handle_CancelsOrder_AndRestoresStock()
    {
        await using var db = NewInMemoryDb();
        var product = new Product("Keyboard", "SKU-K", 50m, 10);
        db.Products.Add(product);
        await db.SaveChangesAsync();

        // Create an order that reserves 3 units (stock 10 -> 7).
        var created = await new CreateOrderHandler(db, TestNotifier.Instance).Handle(
            new CreateOrderCommand("Bob", new[] { new CreateOrderItemDto(product.Id, 3) }),
            CancellationToken.None);

        var result = await new CancelOrderHandler(db, TestNotifier.Instance).Handle(
            new CancelOrderCommand(created.Id), CancellationToken.None);

        Assert.Equal("Cancelled", result.Status);
        // Stock is restored back to 10.
        Assert.Equal(10, (await db.Products.FindAsync(product.Id))!.StockQuantity);
    }

    [Fact]
    public async Task Handle_WhenAlreadyCancelled_Throws()
    {
        await using var db = NewInMemoryDb();
        var product = new Product("Keyboard", "SKU-K", 50m, 10);
        db.Products.Add(product);
        await db.SaveChangesAsync();

        var created = await new CreateOrderHandler(db, TestNotifier.Instance).Handle(
            new CreateOrderCommand("Bob", new[] { new CreateOrderItemDto(product.Id, 2) }),
            CancellationToken.None);

        await new CancelOrderHandler(db, TestNotifier.Instance).Handle(
            new CancelOrderCommand(created.Id), CancellationToken.None);

        await Assert.ThrowsAsync<DomainException>(() =>
            new CancelOrderHandler(db, TestNotifier.Instance).Handle(
                new CancelOrderCommand(created.Id), CancellationToken.None));
    }

    [Fact]
    public async Task Handle_WithUnknownOrder_Throws()
    {
        await using var db = NewInMemoryDb();

        await Assert.ThrowsAsync<DomainException>(() =>
            new CancelOrderHandler(db, TestNotifier.Instance).Handle(
                new CancelOrderCommand(999), CancellationToken.None));
    }
}
