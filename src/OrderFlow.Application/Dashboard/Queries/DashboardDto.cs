namespace OrderFlow.Application.Dashboard.Queries;

public record OrdersByStatusDto(int Pending, int Confirmed, int Shipped, int Cancelled);

public record RevenuePointDto(string Date, decimal Total);

public record LowStockDto(int Id, string Name, string Sku, int StockQuantity);

public record DashboardDto(
    int TotalProducts,
    int TotalOrders,
    decimal Revenue,
    OrdersByStatusDto OrdersByStatus,
    IReadOnlyList<LowStockDto> LowStock,
    IReadOnlyList<RevenuePointDto> RevenueByDay);
