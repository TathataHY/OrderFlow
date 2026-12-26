using MediatR;
using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Common.Interfaces;
using OrderFlow.Application.Shipments.Queries;
using OrderFlow.Domain.Exceptions;

namespace OrderFlow.Application.Shipments.Commands;

/// <summary>Marks a shipment as delivered, which also advances its order to Delivered.</summary>
public record DeliverShipmentCommand(int ShipmentId) : IRequest<ShipmentDto>;

public class DeliverShipmentHandler : IRequestHandler<DeliverShipmentCommand, ShipmentDto>
{
    private readonly IAppDbContext _db;
    private readonly IOrderNotifier _notifier;

    public DeliverShipmentHandler(IAppDbContext db, IOrderNotifier notifier)
    {
        _db = db;
        _notifier = notifier;
    }

    public async Task<ShipmentDto> Handle(DeliverShipmentCommand request, CancellationToken cancellationToken)
    {
        var shipment = await _db.Shipments
            .FirstOrDefaultAsync(s => s.Id == request.ShipmentId, cancellationToken)
            ?? throw new DomainException($"Shipment {request.ShipmentId} not found.");

        var order = await _db.Orders
            .FirstOrDefaultAsync(o => o.Id == shipment.OrderId, cancellationToken)
            ?? throw new DomainException($"Order {shipment.OrderId} not found.");

        shipment.MarkDelivered();
        order.MarkDelivered();

        await _db.SaveChangesAsync(cancellationToken);
        await _notifier.OrderChanged(order.Id, order.Status.ToString(), "delivered", cancellationToken);

        var carrier = await _db.Carriers.AsNoTracking()
            .FirstAsync(c => c.Id == shipment.CarrierId, cancellationToken);

        return new ShipmentDto(shipment.Id, shipment.OrderId, order.CustomerName, carrier.Id, carrier.Name,
            carrier.Color, shipment.TrackingNumber, shipment.Status.ToString(), shipment.CreatedAtUtc, shipment.DeliveredAtUtc);
    }
}
