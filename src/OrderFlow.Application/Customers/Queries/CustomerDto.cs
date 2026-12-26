using OrderFlow.Application.Orders.Queries;

namespace OrderFlow.Application.Customers.Queries;

/// <summary>A customer row for the list view, with lightweight order aggregates.</summary>
public record CustomerDto(
    int Id,
    string Name,
    string? Email,
    string? Phone,
    DateTime CreatedAtUtc,
    int OrdersCount,
    decimal TotalSpent);

/// <summary>A single customer plus their order history (for the detail page).</summary>
public record CustomerDetailDto(
    int Id,
    string Name,
    string? Email,
    string? Phone,
    DateTime CreatedAtUtc,
    int OrdersCount,
    decimal TotalSpent,
    IReadOnlyList<OrderDto> Orders);
