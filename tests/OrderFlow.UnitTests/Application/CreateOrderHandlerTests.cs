using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Orders.Commands;
using OrderFlow.Domain.Entities;
using OrderFlow.Domain.Exceptions;
using OrderFlow.Infrastructure.Persistence;
using Xunit;

namespace OrderFlow.UnitTests.Application;

public class CreateOrderHandlerTests
{
    private static AppDbContext NewInMemoryDb()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        return new AppDbContext(options);
    }

    [Fact]
    public async Task Handle_CreatesConfirmedOrder_AndDecrementsStock()
    {
        await using var db = NewInMemoryDb();
        var product = new Product("Keyboard", "SKU-K", 50m, 10);
        db.Products.Add(product);
        await db.SaveChangesAsync();

        var handler = new CreateOrderHandler(db, TestNotifier.Instance);
        var command = new CreateOrderCommand("Bob", new[] { new CreateOrderItemDto(product.Id, 3) });

        var result = await handler.Handle(command, CancellationToken.None);

        Assert.Equal("Bob", result.CustomerName);
        Assert.Equal("Confirmed", result.Status);
        Assert.Equal(150m, result.Total);
        Assert.Equal(7, (await db.Products.FindAsync(product.Id))!.StockQuantity);
        Assert.Single(await db.Orders.ToListAsync());
    }

    [Fact]
    public async Task Handle_WithInsufficientStock_Throws()
    {
        await using var db = NewInMemoryDb();
        var product = new Product("Keyboard", "SKU-K", 50m, 2);
        db.Products.Add(product);
        await db.SaveChangesAsync();

        var handler = new CreateOrderHandler(db, TestNotifier.Instance);
        var command = new CreateOrderCommand("Bob", new[] { new CreateOrderItemDto(product.Id, 5) });

        await Assert.ThrowsAsync<DomainException>(
            () => handler.Handle(command, CancellationToken.None));
    }

    [Fact]
    public async Task Handle_WithUnknownProduct_Throws()
    {
        await using var db = NewInMemoryDb();

        var handler = new CreateOrderHandler(db, TestNotifier.Instance);
        var command = new CreateOrderCommand("Bob", new[] { new CreateOrderItemDto(999, 1) });

        await Assert.ThrowsAsync<DomainException>(
            () => handler.Handle(command, CancellationToken.None));
    }
}
