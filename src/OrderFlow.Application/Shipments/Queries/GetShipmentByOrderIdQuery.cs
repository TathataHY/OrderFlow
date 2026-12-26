using MediatR;
using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Common.Interfaces;

namespace OrderFlow.Application.Shipments.Queries;

/// <summary>The shipment for a given order, or null if it has not been shipped.</summary>
public record GetShipmentByOrderIdQuery(int OrderId) : IRequest<ShipmentDto?>;

public class GetShipmentByOrderIdHandler : IRequestHandler<GetShipmentByOrderIdQuery, ShipmentDto?>
{
    private readonly IAppDbContext _db;

    public GetShipmentByOrderIdHandler(IAppDbContext db) => _db = db;

    public async Task<ShipmentDto?> Handle(GetShipmentByOrderIdQuery request, CancellationToken cancellationToken)
    {
        var row = await (
            from s in _db.Shipments.AsNoTracking()
            join c in _db.Carriers.AsNoTracking() on s.CarrierId equals c.Id
            join o in _db.Orders.AsNoTracking() on s.OrderId equals o.Id
            where s.OrderId == request.OrderId
            select new { s, c, o }).FirstOrDefaultAsync(cancellationToken);

        if (row is null) return null;

        return new ShipmentDto(
            row.s.Id, row.s.OrderId, row.o.CustomerName, row.c.Id, row.c.Name, row.c.Color,
            row.s.TrackingNumber, row.s.Status.ToString(), row.s.CreatedAtUtc, row.s.DeliveredAtUtc);
    }
}
