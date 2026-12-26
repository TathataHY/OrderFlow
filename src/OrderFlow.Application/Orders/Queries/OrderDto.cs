namespace OrderFlow.Application.Orders.Queries;

public record OrderItemDto(int ProductId, string ProductName, decimal UnitPrice, int Quantity, decimal Subtotal);

public record OrderDto(
    int Id,
    string CustomerName,
    int? CustomerId,
    DateTime CreatedAtUtc,
    string Status,
    decimal Total,
    IReadOnlyList<OrderItemDto> Items);
