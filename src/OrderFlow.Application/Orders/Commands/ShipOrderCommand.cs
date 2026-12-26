using MediatR;
using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Common.Interfaces;
using OrderFlow.Application.Orders.Queries;
using OrderFlow.Domain.Exceptions;

namespace OrderFlow.Application.Orders.Commands;

public record ShipOrderCommand(int OrderId) : IRequest<OrderDto>;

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

        order.Ship();

        await _db.SaveChangesAsync(cancellationToken);

        await _notifier.OrderChanged(order.Id, order.Status.ToString(), "shipped", cancellationToken);
        return order.ToDto();
    }
}
