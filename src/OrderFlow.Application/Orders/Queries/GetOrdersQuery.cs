using MediatR;
using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Common.Interfaces;
using OrderFlow.Application.Common.Models;
using OrderFlow.Domain.Enums;

namespace OrderFlow.Application.Orders.Queries;

/// <summary>
/// Returns a page of orders, optionally filtered by status (Pending/Confirmed/Shipped/Cancelled).
/// </summary>
public record GetOrdersQuery(int Page = 1, int PageSize = 20, string? Status = null)
    : IRequest<PagedResult<OrderDto>>;

public class GetOrdersHandler : IRequestHandler<GetOrdersQuery, PagedResult<OrderDto>>
{
    private readonly IAppDbContext _db;

    public GetOrdersHandler(IAppDbContext db) => _db = db;

    public async Task<PagedResult<OrderDto>> Handle(
        GetOrdersQuery request,
        CancellationToken cancellationToken)
    {
        var page = request.Page < 1 ? 1 : request.Page;
        var pageSize = request.PageSize is < 1 or > 100 ? 20 : request.PageSize;

        var query = _db.Orders.AsNoTracking().Include(o => o.Items).AsQueryable();

        if (!string.IsNullOrWhiteSpace(request.Status) &&
            Enum.TryParse<OrderStatus>(request.Status, ignoreCase: true, out var status))
        {
            query = query.Where(o => o.Status == status);
        }

        var totalCount = await query.CountAsync(cancellationToken);

        var orders = await query
            .OrderByDescending(o => o.CreatedAtUtc)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        var items = orders.Select(o => o.ToDto()).ToList();
        return new PagedResult<OrderDto>(items, page, pageSize, totalCount);
    }
}
