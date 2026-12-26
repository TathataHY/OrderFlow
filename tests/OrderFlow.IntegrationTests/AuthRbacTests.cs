using System.Net;
using System.Net.Http.Json;

namespace OrderFlow.IntegrationTests;

public class AuthRbacTests : IClassFixture<OrderFlowWebAppFactory>
{
    private readonly OrderFlowWebAppFactory _factory;

    public AuthRbacTests(OrderFlowWebAppFactory factory) => _factory = factory;

    [Fact]
    public async Task Login_WithValidDemoCredentials_ReturnsAdminToken()
    {
        var client = _factory.CreateClient();

        var response = await client.PostAsJsonAsync("/api/auth/login",
            new { username = "demo", password = "demo12345" });

        response.EnsureSuccessStatusCode();
        var auth = await response.Content.ReadFromJsonAsync<AuthResponse>(ApiHelpers.Json);
        Assert.NotNull(auth);
        Assert.False(string.IsNullOrWhiteSpace(auth!.Token));
        Assert.Equal("Admin", auth.Role);
    }

    [Fact]
    public async Task Login_WithWrongPassword_ReturnsBadRequest()
    {
        var client = _factory.CreateClient();

        var response = await client.PostAsJsonAsync("/api/auth/login",
            new { username = "demo", password = "nope" });

        // Domain exceptions are mapped to 400 by the exception middleware.
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task CreateProduct_WithoutToken_Returns401()
    {
        var client = _factory.CreateClient();

        var response = await client.PostAsJsonAsync("/api/products",
            new { name = "Anon Widget", sku = "ANON-1", price = 9.99m, stockQuantity = 5 });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task CreateProduct_AsViewer_Returns403()
    {
        var client = await _factory.ViewerClientAsync();

        var response = await client.PostAsJsonAsync("/api/products",
            new { name = "Viewer Widget", sku = "VIEW-1", price = 9.99m, stockQuantity = 5 });

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task CreateProduct_AsAdmin_Returns201()
    {
        var client = await _factory.AdminClientAsync();

        var response = await client.PostAsJsonAsync("/api/products",
            new { name = "Admin Widget", sku = "ADMIN-1", price = 12.50m, stockQuantity = 7 });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var product = await response.Content.ReadFromJsonAsync<ProductResponse>(ApiHelpers.Json);
        Assert.NotNull(product);
        Assert.Equal("Admin Widget", product!.Name);
        Assert.True(product.Id > 0);
    }
}
