using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Products.Queries;
using OrderFlow.Domain.Entities;
using OrderFlow.Infrastructure.Persistence;
using Xunit;

namespace OrderFlow.UnitTests.Application;

public class GetProductsHandlerTests
{
    private static AppDbContext NewInMemoryDb()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        return new AppDbContext(options);
    }

    [Fact]
    public async Task Handle_PaginatesResults()
    {
        await using var db = NewInMemoryDb();
        for (var i = 1; i <= 7; i++)
            db.Products.Add(new Product($"Product {i:00}", $"SKU-{i:00}", i, i));
        await db.SaveChangesAsync();

        var page2 = await new GetProductsHandler(db).Handle(
            new GetProductsQuery(Page: 2, PageSize: 3), CancellationToken.None);

        Assert.Equal(7, page2.TotalCount);
        Assert.Equal(3, page2.TotalPages);
        Assert.Equal(2, page2.Page);
        Assert.Equal(3, page2.Items.Count);
        // Ordered by name, so page 2 of size 3 starts at the 4th product.
        Assert.Equal("Product 04", page2.Items[0].Name);
        Assert.True(page2.HasNext);
        Assert.True(page2.HasPrevious);
    }
}
