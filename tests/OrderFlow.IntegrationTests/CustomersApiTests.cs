using System.Net;
using System.Net.Http.Json;

namespace OrderFlow.IntegrationTests;

public class CustomersApiTests : IClassFixture<OrderFlowWebAppFactory>
{
    private readonly OrderFlowWebAppFactory _factory;

    public CustomersApiTests(OrderFlowWebAppFactory factory) => _factory = factory;

    [Fact]
    public async Task Get_ReturnsSeededCustomers()
    {
        var client = _factory.CreateClient();

        var page = await client.GetFromJsonAsync<PagedResponse<CustomerResponse>>("/api/customers", ApiHelpers.Json);

        Assert.NotNull(page);
        Assert.True(page!.TotalCount >= 4);
    }

    [Fact]
    public async Task Create_AsViewer_Returns403()
    {
        var client = await _factory.ViewerClientAsync();

        var response = await client.PostAsJsonAsync("/api/customers",
            new { name = "Blocked Co", email = (string?)null, phone = (string?)null });

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Create_AsAdmin_ThenGetById_ReturnsDetail()
    {
        var client = await _factory.AdminClientAsync();

        var created = await (await client.PostAsJsonAsync("/api/customers",
            new { name = "Zen Traders", email = "zen@example.com", phone = "+56 9 0000 0000" }))
            .Content.ReadFromJsonAsync<CustomerResponse>(ApiHelpers.Json);

        Assert.NotNull(created);
        var detail = await client.GetFromJsonAsync<CustomerDetailResponse>(
            $"/api/customers/{created!.Id}", ApiHelpers.Json);

        Assert.Equal("Zen Traders", detail!.Name);
        Assert.Equal("zen@example.com", detail.Email);
        Assert.Empty(detail.Orders);
    }

    [Fact]
    public async Task OrderLinkedToCustomer_ShowsInCustomerHistoryAndTotalSpent()
    {
        var client = await _factory.AdminClientAsync();

        var customer = await (await client.PostAsJsonAsync("/api/customers",
            new { name = "History Co", email = (string?)null, phone = (string?)null }))
            .Content.ReadFromJsonAsync<CustomerResponse>(ApiHelpers.Json);

        var products = await client.GetFromJsonAsync<PagedResponse<ProductResponse>>(
            "/api/products?pageSize=100", ApiHelpers.Json);
        var product = products!.Items.First(p => p.StockQuantity > 2);

        var order = await (await client.PostAsJsonAsync("/api/orders", new
        {
            customerName = "ignored, replaced by customer name",
            customerId = customer!.Id,
            items = new[] { new { productId = product.Id, quantity = 2 } }
        })).Content.ReadFromJsonAsync<OrderResponse>(ApiHelpers.Json);

        // The order is linked and its snapshot name comes from the customer.
        Assert.Equal(customer.Id, order!.CustomerId);
        Assert.Equal("History Co", order.CustomerName);

        var detail = await client.GetFromJsonAsync<CustomerDetailResponse>(
            $"/api/customers/{customer.Id}", ApiHelpers.Json);
        Assert.Equal(1, detail!.OrdersCount);
        Assert.Equal(product.Price * 2, detail.TotalSpent);
        Assert.Single(detail.Orders);
    }
}
