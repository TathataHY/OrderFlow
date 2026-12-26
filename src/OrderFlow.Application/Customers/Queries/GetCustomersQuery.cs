using MediatR;
using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Common.Interfaces;
using OrderFlow.Application.Common.Models;
using OrderFlow.Domain.Enums;

namespace OrderFlow.Application.Customers.Queries;

/// <summary>Returns a page of customers. Optional ?search= filters by name or email.</summary>
public record GetCustomersQuery(int Page = 1, int PageSize = 20, string? Search = null)
    : IRequest<PagedResult<CustomerDto>>;

public class GetCustomersHandler : IRequestHandler<GetCustomersQuery, PagedResult<CustomerDto>>
{
    private readonly IAppDbContext _db;

    public GetCustomersHandler(IAppDbContext db) => _db = db;

    public async Task<PagedResult<CustomerDto>> Handle(
        GetCustomersQuery request,
        CancellationToken cancellationToken)
    {
        var page = request.Page < 1 ? 1 : request.Page;
        var pageSize = request.PageSize is < 1 or > 100 ? 20 : request.PageSize;

        var query = _db.Customers.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var term = request.Search.Trim().ToLower();
            query = query.Where(c =>
                c.Name.ToLower().Contains(term) ||
                (c.Email != null && c.Email.ToLower().Contains(term)));
        }

        var totalCount = await query.CountAsync(cancellationToken);

        var customers = await query
            .OrderBy(c => c.Name)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        // Aggregate active (non-cancelled) orders for just the customers on this page.
        var ids = customers.Select(c => c.Id).ToList();
        var orders = await _db.Orders.AsNoTracking()
            .Include(o => o.Items)
            .Where(o => o.CustomerId != null && ids.Contains(o.CustomerId.Value)
                        && o.Status != OrderStatus.Cancelled)
            .ToListAsync(cancellationToken);

        var byCustomer = orders
            .GroupBy(o => o.CustomerId!.Value)
            .ToDictionary(g => g.Key, g => (Count: g.Count(), Total: g.Sum(o => o.Total)));

        var items = customers.Select(c =>
        {
            byCustomer.TryGetValue(c.Id, out var agg);
            return new CustomerDto(c.Id, c.Name, c.Email, c.Phone, c.CreatedAtUtc, agg.Count, agg.Total);
        }).ToList();

        return new PagedResult<CustomerDto>(items, page, pageSize, totalCount);
    }
}
