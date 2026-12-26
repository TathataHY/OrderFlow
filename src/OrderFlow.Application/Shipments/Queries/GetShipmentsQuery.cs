using MediatR;
using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Common.Interfaces;
using OrderFlow.Application.Common.Models;
using OrderFlow.Domain.Enums;

namespace OrderFlow.Application.Shipments.Queries;

/// <summary>
/// A page of shipments, newest first. Optional filters by status and carrier.
/// </summary>
public record GetShipmentsQuery(int Page = 1, int PageSize = 20, string? Status = null, int? CarrierId = null)
    : IRequest<PagedResult<ShipmentDto>>;

public class GetShipmentsHandler : IRequestHandler<GetShipmentsQuery, PagedResult<ShipmentDto>>
{
    private readonly IAppDbContext _db;

    public GetShipmentsHandler(IAppDbContext db) => _db = db;

    public async Task<PagedResult<ShipmentDto>> Handle(GetShipmentsQuery request, CancellationToken cancellationToken)
    {
        var page = request.Page < 1 ? 1 : request.Page;
        var pageSize = request.PageSize is < 1 or > 100 ? 20 : request.PageSize;

        var query =
            from s in _db.Shipments.AsNoTracking()
            join c in _db.Carriers.AsNoTracking() on s.CarrierId equals c.Id
            join o in _db.Orders.AsNoTracking() on s.OrderId equals o.Id
            select new { s, c, o };

        if (!string.IsNullOrWhiteSpace(request.Status)
            && Enum.TryParse<ShipmentStatus>(request.Status, true, out var status))
        {
            query = query.Where(x => x.s.Status == status);
        }

        if (request.CarrierId is > 0)
        {
            query = query.Where(x => x.s.CarrierId == request.CarrierId);
        }

        var totalCount = await query.CountAsync(cancellationToken);

        var rows = await query
            .OrderByDescending(x => x.s.CreatedAtUtc)
            .ThenByDescending(x => x.s.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        var items = rows.Select(x => new ShipmentDto(
            x.s.Id, x.s.OrderId, x.o.CustomerName, x.c.Id, x.c.Name, x.c.Color,
            x.s.TrackingNumber, x.s.Status.ToString(), x.s.CreatedAtUtc, x.s.DeliveredAtUtc)).ToList();

        return new PagedResult<ShipmentDto>(items, page, pageSize, totalCount);
    }
}
