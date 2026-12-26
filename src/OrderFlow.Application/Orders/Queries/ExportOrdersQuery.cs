using MediatR;
using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Common.Interfaces;
using OrderFlow.Domain.Enums;

namespace OrderFlow.Application.Orders.Queries;

/// <summary>Returns every order (optionally filtered by status and date range) for CSV export — no paging.</summary>
public record ExportOrdersQuery(string? Status = null, DateTime? From = null, DateTime? To = null)
    : IRequest<IReadOnlyList<OrderDto>>;

public class ExportOrdersHandler : IRequestHandler<ExportOrdersQuery, IReadOnlyList<OrderDto>>
{
    private readonly IAppDbContext _db;

    public ExportOrdersHandler(IAppDbContext db) => _db = db;

    public async Task<IReadOnlyList<OrderDto>> Handle(ExportOrdersQuery request, CancellationToken cancellationToken)
    {
        var query = _db.Orders.AsNoTracking().Include(o => o.Items).AsQueryable();

        if (!string.IsNullOrWhiteSpace(request.Status) &&
            Enum.TryParse<OrderStatus>(request.Status, ignoreCase: true, out var status))
        {
            query = query.Where(o => o.Status == status);
        }

        if (request.From is DateTime from)
            query = query.Where(o => o.CreatedAtUtc >= from.Date);
        if (request.To is DateTime to)
            query = query.Where(o => o.CreatedAtUtc < to.Date.AddDays(1));

        var orders = await query.OrderByDescending(o => o.CreatedAtUtc).ToListAsync(cancellationToken);
        return orders.Select(o => o.ToDto()).ToList();
    }
}
