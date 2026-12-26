using System.Net;
using System.Net.Http.Json;

namespace OrderFlow.IntegrationTests;

public class ShipmentsApiTests : IClassFixture<OrderFlowWebAppFactory>
{
    private readonly OrderFlowWebAppFactory _factory;

    public ShipmentsApiTests(OrderFlowWebAppFactory factory) => _factory = factory;

    private async Task<(OrderResponse order, CarrierResponse carrier)> ShippableOrderAsync(HttpClient client)
    {
        var products = await client.GetFromJsonAsync<PagedResponse<ProductResponse>>(
            "/api/products?pageSize=100", ApiHelpers.Json);
        var product = products!.Items.First(p => p.StockQuantity > 2);

        var order = await (await client.PostAsJsonAsync("/api/orders", new
        {
            customerName = "Shipment Buyer",
            items = new[] { new { productId = product.Id, quantity = 1 } }
        })).Content.ReadFromJsonAsync<OrderResponse>(ApiHelpers.Json);

        var carriers = await client.GetFromJsonAsync<List<CarrierResponse>>("/api/carriers", ApiHelpers.Json);
        return (order!, carriers![0]);
    }

    [Fact]
    public async Task Shipping_CreatesShipment_WithTracking()
    {
        var client = await _factory.AdminClientAsync();
        var (order, carrier) = await ShippableOrderAsync(client);

        var ship = await client.PostAsJsonAsync($"/api/orders/{order.Id}/ship", new { carrierId = carrier.Id });
        ship.EnsureSuccessStatusCode();

        // The shipment is readable (public) by its order.
        var shipment = await client.GetFromJsonAsync<ShipmentResponse>(
            $"/api/shipments/by-order/{order.Id}", ApiHelpers.Json);

        Assert.Equal(carrier.Id, shipment!.CarrierId);
        Assert.Equal("InTransit", shipment.Status);
        Assert.StartsWith(carrier.Code + "-", shipment.TrackingNumber);
    }

    [Fact]
    public async Task Delivering_Shipment_AdvancesOrderToDelivered()
    {
        var client = await _factory.AdminClientAsync();
        var (order, carrier) = await ShippableOrderAsync(client);
        await client.PostAsJsonAsync($"/api/orders/{order.Id}/ship", new { carrierId = carrier.Id });

        var shipment = await client.GetFromJsonAsync<ShipmentResponse>(
            $"/api/shipments/by-order/{order.Id}", ApiHelpers.Json);

        var deliver = await client.PostAsync($"/api/shipments/{shipment!.Id}/deliver", null);
        deliver.EnsureSuccessStatusCode();
        var delivered = await deliver.Content.ReadFromJsonAsync<ShipmentResponse>(ApiHelpers.Json);
        Assert.Equal("Delivered", delivered!.Status);
        Assert.NotNull(delivered.DeliveredAtUtc);

        var updatedOrder = await client.GetFromJsonAsync<OrderResponse>(
            $"/api/orders/{order.Id}", ApiHelpers.Json);
        Assert.Equal("Delivered", updatedOrder!.Status);
    }

    [Fact]
    public async Task Viewer_CannotDeliver_Shipment()
    {
        var admin = await _factory.AdminClientAsync();
        var (order, carrier) = await ShippableOrderAsync(admin);
        await admin.PostAsJsonAsync($"/api/orders/{order.Id}/ship", new { carrierId = carrier.Id });
        var shipment = await admin.GetFromJsonAsync<ShipmentResponse>(
            $"/api/shipments/by-order/{order.Id}", ApiHelpers.Json);

        var viewer = await _factory.ViewerClientAsync();
        var deliver = await viewer.PostAsync($"/api/shipments/{shipment!.Id}/deliver", null);
        Assert.Equal(HttpStatusCode.Forbidden, deliver.StatusCode);
    }

    [Fact]
    public async Task Carriers_Are_Listed_Publicly()
    {
        var client = _factory.CreateClient();
        var carriers = await client.GetFromJsonAsync<List<CarrierResponse>>("/api/carriers", ApiHelpers.Json);
        Assert.NotNull(carriers);
        Assert.NotEmpty(carriers!);
    }

    [Fact]
    public async Task Admin_Can_Create_Carrier()
    {
        var client = await _factory.AdminClientAsync();
        var code = "T" + Guid.NewGuid().ToString("N")[..6].ToUpperInvariant();

        var response = await client.PostAsJsonAsync("/api/carriers",
            new { name = "Test Carrier", code, color = "#123456" });
        response.EnsureSuccessStatusCode();
        var created = await response.Content.ReadFromJsonAsync<CarrierResponse>(ApiHelpers.Json);
        Assert.Equal(code, created!.Code);
    }

    [Fact]
    public async Task Viewer_CannotCreate_Carrier()
    {
        var client = await _factory.ViewerClientAsync();
        var response = await client.PostAsJsonAsync("/api/carriers",
            new { name = "Nope", code = "NOPE1", color = "#000000" });
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }
}
