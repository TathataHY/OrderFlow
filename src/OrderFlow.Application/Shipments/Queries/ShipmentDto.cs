namespace OrderFlow.Application.Shipments.Queries;

public record ShipmentDto(
    int Id,
    int OrderId,
    string CustomerName,
    int CarrierId,
    string CarrierName,
    string CarrierColor,
    string TrackingNumber,
    string Status,
    DateTime CreatedAtUtc,
    DateTime? DeliveredAtUtc);
