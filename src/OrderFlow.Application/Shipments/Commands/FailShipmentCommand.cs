using MediatR;
using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Common.Interfaces;
using OrderFlow.Application.Shipments.Queries;
using OrderFlow.Domain.Exceptions;

namespace OrderFlow.Application.Shipments.Commands;

/// <summary>Marks a shipment as failed (delivery attempt did not succeed). The order stays Shipped.</summary>
public record FailShipmentCommand(int ShipmentId) : IRequest<ShipmentDto>;

public class FailShipmentHandler : IRequestHandler<FailShipmentCommand, ShipmentDto>
{
    private readonly IAppDbContext _db;
    private readonly IOrderNotifier _notifier;

    public FailShipmentHandler(IAppDbContext db, IOrderNotifier notifier)
    {
        _db = db;
        _notifier = notifier;
    }

    public async Task<ShipmentDto> Handle(FailShipmentCommand request, CancellationToken cancellationToken)
    {
        var shipment = await _db.Shipments
            .FirstOrDefaultAsync(s => s.Id == request.ShipmentId, cancellationToken)
            ?? throw new DomainException($"Shipment {request.ShipmentId} not found.");

        shipment.MarkFailed();
        await _db.SaveChangesAsync(cancellationToken);
        await _notifier.OrderChanged(shipment.OrderId, "Shipped", "shipment-failed", cancellationToken);

        var row = await (
            from c in _db.Carriers.AsNoTracking()
            where c.Id == shipment.CarrierId
            select c).FirstAsync(cancellationToken);
        var order = await _db.Orders.AsNoTracking().FirstAsync(o => o.Id == shipment.OrderId, cancellationToken);

        return new ShipmentDto(shipment.Id, shipment.OrderId, order.CustomerName, row.Id, row.Name, row.Color,
            shipment.TrackingNumber, shipment.Status.ToString(), shipment.CreatedAtUtc, shipment.DeliveredAtUtc);
    }
}
