using OrderFlow.Domain.Enums;
using OrderFlow.Domain.Exceptions;

namespace OrderFlow.Domain.Entities;

/// <summary>
/// The delivery of an order by a carrier. Created when an order is shipped and
/// advanced through its own lifecycle (in transit → delivered / failed).
/// </summary>
public class Shipment
{
    public int Id { get; private set; }
    public int OrderId { get; private set; }
    public int CarrierId { get; private set; }
    public string TrackingNumber { get; private set; } = string.Empty;
    public ShipmentStatus Status { get; private set; }
    public DateTime CreatedAtUtc { get; private set; }
    public DateTime? DeliveredAtUtc { get; private set; }

    // EF Core
    private Shipment() { }

    public Shipment(int orderId, int carrierId, string trackingNumber)
    {
        if (orderId <= 0) throw new DomainException("A shipment must belong to an order.");
        if (carrierId <= 0) throw new DomainException("A shipment must have a carrier.");
        if (string.IsNullOrWhiteSpace(trackingNumber)) throw new DomainException("Tracking number is required.");

        OrderId = orderId;
        CarrierId = carrierId;
        TrackingNumber = trackingNumber.Trim();
        Status = ShipmentStatus.InTransit;
        CreatedAtUtc = DateTime.UtcNow;
    }

    public void MarkDelivered()
    {
        if (Status == ShipmentStatus.Delivered)
            throw new DomainException("Shipment is already delivered.");
        if (Status == ShipmentStatus.Failed)
            throw new DomainException("A failed shipment cannot be delivered.");

        Status = ShipmentStatus.Delivered;
        DeliveredAtUtc = DateTime.UtcNow;
    }

    public void MarkFailed()
    {
        if (Status == ShipmentStatus.Delivered)
            throw new DomainException("A delivered shipment cannot be marked as failed.");

        Status = ShipmentStatus.Failed;
    }
}
