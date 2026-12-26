using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace OrderFlow.IntegrationTests;

public static class ApiHelpers
{
    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    /// <summary>Logs in and returns a client with the bearer token attached.</summary>
    public static async Task<HttpClient> AuthenticatedClientAsync(
        this OrderFlowWebAppFactory factory, string username, string password)
    {
        var client = factory.CreateClient();
        var response = await client.PostAsJsonAsync("/api/auth/login",
            new { username, password });
        response.EnsureSuccessStatusCode();

        var auth = await response.Content.ReadFromJsonAsync<AuthResponse>(Json);
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth!.Token);
        return client;
    }

    public static Task<HttpClient> AdminClientAsync(this OrderFlowWebAppFactory factory)
        => factory.AuthenticatedClientAsync("demo", "demo12345");

    public static Task<HttpClient> ViewerClientAsync(this OrderFlowWebAppFactory factory)
        => factory.AuthenticatedClientAsync("viewer", "viewer12345");
}

// Lightweight mirrors of the API responses, for deserialization in tests.
public record AuthResponse(string Token, string Username, string Role);
public record ProductResponse(int Id, string Name, string Sku, decimal Price, int StockQuantity);
public record OrderItemResponse(int ProductId, string ProductName, decimal UnitPrice, int Quantity, decimal Subtotal);
public record OrderResponse(int Id, string CustomerName, int? CustomerId, DateTime CreatedAtUtc,
    string Status, decimal Total, List<OrderItemResponse> Items);
public record CustomerResponse(int Id, string Name, string? Email, string? Phone,
    DateTime CreatedAtUtc, int OrdersCount, decimal TotalSpent);
public record CustomerDetailResponse(int Id, string Name, string? Email, string? Phone,
    DateTime CreatedAtUtc, int OrdersCount, decimal TotalSpent, List<OrderResponse> Orders);
public record DashboardResponse(int TotalProducts, int TotalOrders, decimal Revenue,
    OrdersByStatusResponse OrdersByStatus, List<LowStockResponse> LowStock, List<RevenuePointResponse> RevenueByDay);
public record OrdersByStatusResponse(int Pending, int Confirmed, int Shipped, int Cancelled, int Delivered);
public record LowStockResponse(int Id, string Name, string Sku, int StockQuantity);
public record RevenuePointResponse(string Date, decimal Total);
public record PagedResponse<T>(List<T> Items, int Page, int PageSize, int TotalCount, int TotalPages);
public record CarrierResponse(int Id, string Name, string Code, string Color, int ActiveShipments);
public record ShipmentResponse(int Id, int OrderId, string CustomerName, int CarrierId, string CarrierName,
    string CarrierColor, string TrackingNumber, string Status, DateTime CreatedAtUtc, DateTime? DeliveredAtUtc);
