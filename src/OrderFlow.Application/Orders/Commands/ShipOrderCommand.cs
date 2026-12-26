using MediatR;
using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Common.Interfaces;
using OrderFlow.Application.Orders.Queries;
using OrderFlow.Domain.Entities;
using OrderFlow.Domain.Exceptions;

namespace OrderFlow.Application.Orders.Commands;

/// <summary>
/// Ships an order through a carrier: marks it shipped and creates a shipment
/// (with a tracking number) that the carrier then delivers.
/// </summary>
public record ShipOrderCommand(int OrderId, int CarrierId) : IRequest<OrderDto>;

public class ShipOrderHandler : IRequestHandler<ShipOrderCommand, OrderDto>
{
    private readonly IAppDbContext _db;
    private readonly IOrderNotifier _notifier;

    public ShipOrderHandler(IAppDbContext db, IOrderNotifier notifier)
    {
        _db = db;
        _notifier = notifier;
    }

    public async Task<OrderDto> Handle(ShipOrderCommand request, CancellationToken cancellationToken)
    {
        var order = await _db.Orders
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == request.OrderId, cancellationToken)
            ?? throw new DomainException($"Order {request.OrderId} not found.");

        var carrier = await _db.Carriers
            .FirstOrDefaultAsync(c => c.Id == request.CarrierId, cancellationToken)
            ?? throw new DomainException($"Carrier {request.CarrierId} not found.");

        order.Ship();

        var tracking = GenerateTracking(carrier.Code);
        _db.Shipments.Add(new Shipment(order.Id, carrier.Id, tracking));

        await _db.SaveChangesAsync(cancellationToken);

        await _notifier.OrderChanged(order.Id, order.Status.ToString(), "shipped", cancellationToken);
        return order.ToDto();
    }

    private static string GenerateTracking(string carrierCode)
    {
        var suffix = Guid.NewGuid().ToString("N")[..8].ToUpperInvariant();
        return $"{carrierCode}-{DateTime.UtcNow:yyMMdd}-{suffix}";
    }
}
