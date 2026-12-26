using System.Net.Http.Json;

namespace OrderFlow.IntegrationTests;

public class ProductsApiTests : IClassFixture<OrderFlowWebAppFactory>
{
    private readonly OrderFlowWebAppFactory _factory;

    public ProductsApiTests(OrderFlowWebAppFactory factory) => _factory = factory;

    [Fact]
    public async Task Get_ReturnsSeededProducts()
    {
        var client = _factory.CreateClient();

        var page = await client.GetFromJsonAsync<PagedResponse<ProductResponse>>("/api/products", ApiHelpers.Json);

        Assert.NotNull(page);
        Assert.True(page!.TotalCount >= 4);
        Assert.Contains(page.Items, p => p.Sku == "ACC-001");
    }

    [Fact]
    public async Task Get_WithSearch_FiltersByNameOrSku()
    {
        var client = _factory.CreateClient();

        var page = await client.GetFromJsonAsync<PagedResponse<ProductResponse>>(
            "/api/products?search=keyboard", ApiHelpers.Json);

        Assert.NotNull(page);
        Assert.All(page!.Items, p =>
            Assert.True(p.Name.Contains("keyboard", StringComparison.OrdinalIgnoreCase) ||
                        p.Sku.Contains("keyboard", StringComparison.OrdinalIgnoreCase)));
    }

    [Fact]
    public async Task ExportCsv_ReturnsCsvWithHeaderAndRows()
    {
        var client = _factory.CreateClient();

        var response = await client.GetAsync("/api/products/export.csv");

        response.EnsureSuccessStatusCode();
        Assert.Equal("text/csv", response.Content.Headers.ContentType?.MediaType);
        var csv = await response.Content.ReadAsStringAsync();
        Assert.Contains("Id,Name,SKU,Price,Stock", csv);
        Assert.Contains("ACC-001", csv);
    }

    [Fact]
    public async Task Update_AsAdmin_ChangesPriceAndStock()
    {
        var client = await _factory.AdminClientAsync();

        // Create first so the test owns the row it edits.
        var created = await (await client.PostAsJsonAsync("/api/products",
            new { name = "Editable", sku = "EDIT-1", price = 10m, stockQuantity = 3 }))
            .Content.ReadFromJsonAsync<ProductResponse>(ApiHelpers.Json);

        var update = await client.PutAsJsonAsync($"/api/products/{created!.Id}",
            new { id = created.Id, name = "Editable Pro", sku = "EDIT-1", price = 20m, stockQuantity = 9 });

        update.EnsureSuccessStatusCode();
        var result = await update.Content.ReadFromJsonAsync<ProductResponse>(ApiHelpers.Json);
        Assert.Equal("Editable Pro", result!.Name);
        Assert.Equal(20m, result.Price);
        Assert.Equal(9, result.StockQuantity);
    }
}
