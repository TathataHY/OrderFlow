using MediatR;
using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Common.Interfaces;
using OrderFlow.Domain.Enums;

namespace OrderFlow.Application.Dashboard.Queries;

public record GetDashboardQuery(int Days = 14, int LowStockThreshold = 30) : IRequest<DashboardDto>;

public class GetDashboardHandler : IRequestHandler<GetDashboardQuery, DashboardDto>
{
    private readonly IAppDbContext _db;

    public GetDashboardHandler(IAppDbContext db) => _db = db;

    public async Task<DashboardDto> Handle(GetDashboardQuery request, CancellationToken cancellationToken)
    {
        var days = request.Days is < 1 or > 90 ? 14 : request.Days;
        var threshold = request.LowStockThreshold < 0 ? 30 : request.LowStockThreshold;

        var products = await _db.Products.AsNoTracking().ToListAsync(cancellationToken);
        var orders = await _db.Orders.AsNoTracking().Include(o => o.Items).ToListAsync(cancellationToken);

        var active = orders.Where(o => o.Status != OrderStatus.Cancelled).ToList();

        var byStatus = new OrdersByStatusDto(
            Pending: orders.Count(o => o.Status == OrderStatus.Pending),
            Confirmed: orders.Count(o => o.Status == OrderStatus.Confirmed),
            Shipped: orders.Count(o => o.Status == OrderStatus.Shipped),
            Cancelled: orders.Count(o => o.Status == OrderStatus.Cancelled));

        var lowStock = products
            .Where(p => p.StockQuantity <= threshold)
            .OrderBy(p => p.StockQuantity)
            .Take(5)
            .Select(p => new LowStockDto(p.Id, p.Name, p.Sku, p.StockQuantity))
            .ToList();

        // A continuous series for the last `days` days (zero-filled), so the chart has a steady axis.
        var today = DateTime.UtcNow.Date;
        var revenueByDay = Enumerable.Range(0, days)
            .Select(offset => today.AddDays(-(days - 1 - offset)))
            .Select(date => new RevenuePointDto(
                date.ToString("yyyy-MM-dd"),
                active.Where(o => o.CreatedAtUtc.Date == date).Sum(o => o.Total)))
            .ToList();

        return new DashboardDto(
            TotalProducts: products.Count,
            TotalOrders: orders.Count,
            Revenue: active.Sum(o => o.Total),
            OrdersByStatus: byStatus,
            LowStock: lowStock,
            RevenueByDay: revenueByDay);
    }
}
