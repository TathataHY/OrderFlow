using MediatR;
using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Common.Interfaces;
using OrderFlow.Application.Orders.Queries;
using OrderFlow.Domain.Exceptions;

namespace OrderFlow.Application.Orders.Commands;

public record CancelOrderCommand(int OrderId) : IRequest<OrderDto>;

public class CancelOrderHandler : IRequestHandler<CancelOrderCommand, OrderDto>
{
    private readonly IAppDbContext _db;
    private readonly IOrderNotifier _notifier;

    public CancelOrderHandler(IAppDbContext db, IOrderNotifier notifier)
    {
        _db = db;
        _notifier = notifier;
    }

    public async Task<OrderDto> Handle(CancelOrderCommand request, CancellationToken cancellationToken)
    {
        var order = await _db.Orders
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == request.OrderId, cancellationToken)
            ?? throw new DomainException($"Order {request.OrderId} not found.");

        // Domain rule: cannot cancel twice.
        order.Cancel();

        // Return the reserved stock to each product.
        foreach (var item in order.Items)
        {
            var product = await _db.Products
                .FirstOrDefaultAsync(p => p.Id == item.ProductId, cancellationToken);
            product?.IncreaseStock(item.Quantity);
        }

        await _db.SaveChangesAsync(cancellationToken);

        await _notifier.OrderChanged(order.Id, order.Status.ToString(), "cancelled", cancellationToken);
        return order.ToDto();
    }
}
