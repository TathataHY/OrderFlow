using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Orders.Commands;
using OrderFlow.Domain.Entities;
using OrderFlow.Domain.Exceptions;
using OrderFlow.Infrastructure.Persistence;
using Xunit;

namespace OrderFlow.UnitTests.Application;

public class ShipOrderHandlerTests
{
    private static AppDbContext NewInMemoryDb()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        return new AppDbContext(options);
    }

    [Fact]
    public async Task Handle_ShipsConfirmedOrder()
    {
        await using var db = NewInMemoryDb();
        var product = new Product("Keyboard", "SKU-K", 50m, 10);
        db.Products.Add(product);
        var carrier = new Carrier("Andes Express", "ANDEX", "#2563eb");
        db.Carriers.Add(carrier);
        await db.SaveChangesAsync();

        var created = await new CreateOrderHandler(db, TestNotifier.Instance).Handle(
            new CreateOrderCommand("Bob", new[] { new CreateOrderItemDto(product.Id, 1) }),
            CancellationToken.None);

        var result = await new ShipOrderHandler(db, TestNotifier.Instance).Handle(
            new ShipOrderCommand(created.Id, carrier.Id), CancellationToken.None);

        Assert.Equal("Shipped", result.Status);

        // Shipping an order must create an in-transit shipment with a tracking number.
        var shipment = await db.Shipments.FirstAsync(s => s.OrderId == created.Id);
        Assert.Equal(carrier.Id, shipment.CarrierId);
        Assert.StartsWith("ANDEX-", shipment.TrackingNumber);
    }

    [Fact]
    public async Task Handle_WithUnknownOrder_Throws()
    {
        await using var db = NewInMemoryDb();

        await Assert.ThrowsAsync<DomainException>(() =>
            new ShipOrderHandler(db, TestNotifier.Instance).Handle(new ShipOrderCommand(999, 1), CancellationToken.None));
    }
}
