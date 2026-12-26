using System.Net;
using System.Net.Http.Json;

namespace OrderFlow.IntegrationTests;

public class OrdersApiTests : IClassFixture<OrderFlowWebAppFactory>
{
    private readonly OrderFlowWebAppFactory _factory;

    public OrdersApiTests(OrderFlowWebAppFactory factory) => _factory = factory;

    private async Task<ProductResponse> FirstProductAsync(HttpClient client)
    {
        var page = await client.GetFromJsonAsync<PagedResponse<ProductResponse>>(
            "/api/products?pageSize=100", ApiHelpers.Json);
        return page!.Items.First(p => p.StockQuantity > 5);
    }

    [Fact]
    public async Task CreateOrder_AsAdmin_ConfirmsAndDecrementsStock()
    {
        var client = await _factory.AdminClientAsync();
        var product = await FirstProductAsync(client);
        var stockBefore = product.StockQuantity;

        var response = await client.PostAsJsonAsync("/api/orders", new
        {
            customerName = "Integration Buyer",
            items = new[] { new { productId = product.Id, quantity = 2 } }
        });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var order = await response.Content.ReadFromJsonAsync<OrderResponse>(ApiHelpers.Json);
        Assert.Equal("Confirmed", order!.Status);
        Assert.Equal(product.Price * 2, order.Total);

        // GET by id returns the same order.
        var fetched = await client.GetFromJsonAsync<OrderResponse>($"/api/orders/{order.Id}", ApiHelpers.Json);
        Assert.Equal(order.Id, fetched!.Id);

        // Stock dropped by the ordered quantity.
        var after = await client.GetFromJsonAsync<PagedResponse<ProductResponse>>(
            "/api/products?pageSize=100", ApiHelpers.Json);
        Assert.Equal(stockBefore - 2, after!.Items.First(p => p.Id == product.Id).StockQuantity);
    }

    [Fact]
    public async Task ShipOrder_MovesConfirmedToShipped()
    {
        var client = await _factory.AdminClientAsync();
        var product = await FirstProductAsync(client);

        var order = await (await client.PostAsJsonAsync("/api/orders", new
        {
            customerName = "Ship Me",
            items = new[] { new { productId = product.Id, quantity = 1 } }
        })).Content.ReadFromJsonAsync<OrderResponse>(ApiHelpers.Json);

        var carriers = await client.GetFromJsonAsync<List<CarrierResponse>>("/api/carriers", ApiHelpers.Json);
        var ship = await client.PostAsJsonAsync($"/api/orders/{order!.Id}/ship", new { carrierId = carriers![0].Id });
        ship.EnsureSuccessStatusCode();
        var shipped = await ship.Content.ReadFromJsonAsync<OrderResponse>(ApiHelpers.Json);
        Assert.Equal("Shipped", shipped!.Status);
    }

    [Fact]
    public async Task CancelOrder_RestoresStock()
    {
        var client = await _factory.AdminClientAsync();
        var product = await FirstProductAsync(client);
        var stockBefore = product.StockQuantity;

        var order = await (await client.PostAsJsonAsync("/api/orders", new
        {
            customerName = "Cancel Me",
            items = new[] { new { productId = product.Id, quantity = 3 } }
        })).Content.ReadFromJsonAsync<OrderResponse>(ApiHelpers.Json);

        var cancel = await client.PostAsync($"/api/orders/{order!.Id}/cancel", null);
        cancel.EnsureSuccessStatusCode();

        var after = await client.GetFromJsonAsync<PagedResponse<ProductResponse>>(
            "/api/products?pageSize=100", ApiHelpers.Json);
        Assert.Equal(stockBefore, after!.Items.First(p => p.Id == product.Id).StockQuantity);
    }

    [Fact]
    public async Task GetById_Unknown_Returns404()
    {
        var client = _factory.CreateClient();

        var response = await client.GetAsync("/api/orders/999999");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task ExportCsv_IsPublicAndReturnsCsv()
    {
        var client = _factory.CreateClient();

        var response = await client.GetAsync("/api/orders/export.csv");

        response.EnsureSuccessStatusCode();
        Assert.Equal("text/csv", response.Content.Headers.ContentType?.MediaType);
        var csv = await response.Content.ReadAsStringAsync();
        Assert.Contains("Id,Customer,Date,Status,Items,Total", csv);
    }
}
