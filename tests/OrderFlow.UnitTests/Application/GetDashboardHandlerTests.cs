using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Dashboard.Queries;
using OrderFlow.Application.Orders.Commands;
using OrderFlow.Domain.Entities;
using OrderFlow.Infrastructure.Persistence;
using Xunit;

namespace OrderFlow.UnitTests.Application;

public class GetDashboardHandlerTests
{
    private static AppDbContext NewInMemoryDb()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        return new AppDbContext(options);
    }

    [Fact]
    public async Task Handle_AggregatesTotalsRevenueAndStatuses()
    {
        await using var db = NewInMemoryDb();
        db.Products.AddRange(
            new Product("A", "SKU-A", 10m, 5),    // low stock
            new Product("B", "SKU-B", 20m, 200));
        await db.SaveChangesAsync();
        var productA = await db.Products.FirstAsync();

        // One confirmed order worth 10 * 3 = 30.
        await new CreateOrderHandler(db, TestNotifier.Instance).Handle(
            new CreateOrderCommand("Buyer", new[] { new CreateOrderItemDto(productA.Id, 3) }),
            CancellationToken.None);

        var result = await new GetDashboardHandler(db).Handle(new GetDashboardQuery(), CancellationToken.None);

        Assert.Equal(2, result.TotalProducts);
        Assert.Equal(1, result.TotalOrders);
        Assert.Equal(30m, result.Revenue);
        Assert.Equal(1, result.OrdersByStatus.Confirmed);
        Assert.Contains(result.LowStock, p => p.Sku == "SKU-A");
        Assert.DoesNotContain(result.LowStock, p => p.Sku == "SKU-B");
        Assert.Equal(14, result.RevenueByDay.Count);
        // Today's bucket holds the order revenue.
        Assert.Equal(30m, result.RevenueByDay[^1].Total);
    }
}
