using System.Net.Http.Json;

namespace OrderFlow.IntegrationTests;

public class DashboardApiTests : IClassFixture<OrderFlowWebAppFactory>
{
    private readonly OrderFlowWebAppFactory _factory;

    public DashboardApiTests(OrderFlowWebAppFactory factory) => _factory = factory;

    [Fact]
    public async Task Get_ReturnsKpisAndDefault14DaySeries()
    {
        var client = _factory.CreateClient();

        var dashboard = await client.GetFromJsonAsync<DashboardResponse>("/api/dashboard", ApiHelpers.Json);

        Assert.NotNull(dashboard);
        Assert.True(dashboard!.TotalProducts >= 4);
        Assert.Equal(14, dashboard.RevenueByDay.Count);
        Assert.NotNull(dashboard.OrdersByStatus);
    }

    [Fact]
    public async Task Get_WithDateRange_ReturnsMatchingBucketCount()
    {
        var client = _factory.CreateClient();
        var to = DateTime.UtcNow.Date;
        var from = to.AddDays(-6); // inclusive 7-day window

        var dashboard = await client.GetFromJsonAsync<DashboardResponse>(
            $"/api/dashboard?from={from:yyyy-MM-dd}&to={to:yyyy-MM-dd}", ApiHelpers.Json);

        Assert.NotNull(dashboard);
        Assert.Equal(7, dashboard!.RevenueByDay.Count);
    }
}
