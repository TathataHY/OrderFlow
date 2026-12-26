using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Common.Interfaces;
using OrderFlow.Application.Orders.Queries;
using OrderFlow.Domain.Entities;
using OrderFlow.Domain.Exceptions;

namespace OrderFlow.Application.Orders.Commands;

public record CreateOrderItemDto(int ProductId, int Quantity);

public record CreateOrderCommand(
    string CustomerName,
    IReadOnlyList<CreateOrderItemDto> Items,
    int? CustomerId = null) : IRequest<OrderDto>;

public class CreateOrderHandler : IRequestHandler<CreateOrderCommand, OrderDto>
{
    private readonly IAppDbContext _db;
    private readonly IOrderNotifier _notifier;

    public CreateOrderHandler(IAppDbContext db, IOrderNotifier notifier)
    {
        _db = db;
        _notifier = notifier;
    }

    public async Task<OrderDto> Handle(CreateOrderCommand request, CancellationToken cancellationToken)
    {
        var customerName = request.CustomerName;

        // When a registered customer is chosen, link the order and snapshot its name.
        if (request.CustomerId is int customerId)
        {
            var customer = await _db.Customers
                .FirstOrDefaultAsync(c => c.Id == customerId, cancellationToken)
                ?? throw new DomainException($"Customer {customerId} not found.");
            customerName = customer.Name;
        }

        var order = new Order(customerName, request.CustomerId);

        foreach (var item in request.Items)
        {
            var product = await _db.Products
                .FirstOrDefaultAsync(p => p.Id == item.ProductId, cancellationToken)
                ?? throw new DomainException($"Product {item.ProductId} not found.");

            // Adding the item decreases stock and enforces the stock rule.
            order.AddItem(product, item.Quantity);
        }

        order.Confirm();

        _db.Orders.Add(order);
        await _db.SaveChangesAsync(cancellationToken);

        await _notifier.OrderChanged(order.Id, order.Status.ToString(), "created", cancellationToken);
        return order.ToDto();
    }
}

public class CreateOrderValidator : AbstractValidator<CreateOrderCommand>
{
    public CreateOrderValidator()
    {
        RuleFor(x => x.CustomerName).NotEmpty().MaximumLength(120);
        RuleFor(x => x.Items).NotEmpty();
        RuleForEach(x => x.Items).ChildRules(items =>
        {
            items.RuleFor(i => i.ProductId).GreaterThan(0);
            items.RuleFor(i => i.Quantity).GreaterThan(0);
        });
    }
}
