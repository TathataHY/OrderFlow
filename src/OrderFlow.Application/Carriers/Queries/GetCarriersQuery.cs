using MediatR;
using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Common.Interfaces;
using OrderFlow.Domain.Enums;

namespace OrderFlow.Application.Carriers.Queries;

/// <summary>All carriers (there are few), with their in-transit shipment count.</summary>
public record GetCarriersQuery : IRequest<IReadOnlyList<CarrierDto>>;

public class GetCarriersHandler : IRequestHandler<GetCarriersQuery, IReadOnlyList<CarrierDto>>
{
    private readonly IAppDbContext _db;

    public GetCarriersHandler(IAppDbContext db) => _db = db;

    public async Task<IReadOnlyList<CarrierDto>> Handle(GetCarriersQuery request, CancellationToken cancellationToken)
    {
        var carriers = await _db.Carriers.AsNoTracking()
            .OrderBy(c => c.Name)
            .ToListAsync(cancellationToken);

        var active = await _db.Shipments.AsNoTracking()
            .Where(s => s.Status == ShipmentStatus.InTransit)
            .GroupBy(s => s.CarrierId)
            .Select(g => new { CarrierId = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        var counts = active.ToDictionary(x => x.CarrierId, x => x.Count);

        return carriers
            .Select(c => new CarrierDto(c.Id, c.Name, c.Code, c.Color,
                counts.TryGetValue(c.Id, out var n) ? n : 0))
            .ToList();
    }
}
