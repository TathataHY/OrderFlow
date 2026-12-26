using MediatR;
using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Common.Interfaces;
using OrderFlow.Domain.Enums;

namespace OrderFlow.Application.Dashboard.Queries;

/// <summary>
/// Dashboard aggregates. With no date range the chart covers the last <paramref name="Days"/>
/// days and the status/revenue totals cover all orders. When <paramref name="From"/>/<paramref name="To"/>
/// are given, every order-based figure is scoped to that (inclusive) range.
/// </summary>
public record GetDashboardQuery(
    int Days = 14,
    int LowStockThreshold = 30,
    DateTime? From = null,
    DateTime? To = null) : IRequest<DashboardDto>;

public class GetDashboardHandler : IRequestHandler<GetDashboardQuery, DashboardDto>
{
    private readonly IAppDbContext _db;

    public GetDashboardHandler(IAppDbContext db) => _db = db;

    public async Task<DashboardDto> Handle(GetDashboardQuery request, CancellationToken cancellationToken)
    {
        var days = request.Days is < 1 or > 90 ? 14 : request.Days;
        var threshold = request.LowStockThreshold < 0 ? 30 : request.LowStockThreshold;

        var products = await _db.Products.AsNoTracking().ToListAsync(cancellationToken);
        var allOrders = await _db.Orders.AsNoTracking().Include(o => o.Items).ToListAsync(cancellationToken);

        // Resolve the window. Explicit range wins; otherwise the trailing `days` window.
        var today = DateTime.UtcNow.Date;
        var ranged = request.From.HasValue || request.To.HasValue;
        var from = (request.From?.Date) ?? today.AddDays(-(days - 1));
        var to = (request.To?.Date) ?? today;
        if (to < from) (from, to) = (to, from);
        // Cap the continuous series to a sane number of buckets.
        var span = (int)(to - from).TotalDays + 1;
        if (span > 92) { from = to.AddDays(-91); span = 92; }

        // Order-based figures are scoped to the window only when a range was supplied.
        var scoped = ranged
            ? allOrders.Where(o => o.CreatedAtUtc.Date >= from && o.CreatedAtUtc.Date <= to).ToList()
            : allOrders;

        var active = scoped.Where(o => o.Status != OrderStatus.Cancelled).ToList();

        var byStatus = new OrdersByStatusDto(
            Pending: scoped.Count(o => o.Status == OrderStatus.Pending),
            Confirmed: scoped.Count(o => o.Status == OrderStatus.Confirmed),
            Shipped: scoped.Count(o => o.Status == OrderStatus.Shipped),
            Cancelled: scoped.Count(o => o.Status == OrderStatus.Cancelled),
            Delivered: scoped.Count(o => o.Status == OrderStatus.Delivered));

        var allShipments = await _db.Shipments.AsNoTracking().ToListAsync(cancellationToken);
        var shipmentStats = new ShipmentsByStatusDto(
            InTransit: allShipments.Count(s => s.Status == ShipmentStatus.InTransit),
            Delivered: allShipments.Count(s => s.Status == ShipmentStatus.Delivered),
            Failed: allShipments.Count(s => s.Status == ShipmentStatus.Failed));

        var lowStock = products
            .Where(p => p.StockQuantity <= threshold)
            .OrderBy(p => p.StockQuantity)
            .Take(5)
            .Select(p => new LowStockDto(p.Id, p.Name, p.Sku, p.StockQuantity))
            .ToList();

        // A continuous, zero-filled daily series over the window so the chart has a steady axis.
        var revenueByDay = Enumerable.Range(0, span)
            .Select(offset => from.AddDays(offset))
            .Select(date => new RevenuePointDto(
                date.ToString("yyyy-MM-dd"),
                active.Where(o => o.CreatedAtUtc.Date == date).Sum(o => o.Total)))
            .ToList();

        return new DashboardDto(
            TotalProducts: products.Count,
            TotalOrders: scoped.Count,
            Revenue: active.Sum(o => o.Total),
            OrdersByStatus: byStatus,
            Shipments: shipmentStats,
            LowStock: lowStock,
            RevenueByDay: revenueByDay);
    }
}
