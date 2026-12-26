using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Common.Interfaces;
using OrderFlow.Application.Orders.Queries;
using OrderFlow.Domain.Entities;
using OrderFlow.Domain.Exceptions;

namespace OrderFlow.Application.Orders.Commands;

public record CreateOrderItemDto(int ProductId, int Quantity);

public record CreateOrderCommand(string CustomerName, IReadOnlyList<CreateOrderItemDto> Items)
    : IRequest<OrderDto>;

public class CreateOrderHandler : IRequestHandler<CreateOrderCommand, OrderDto>
{
    private readonly IAppDbContext _db;

    public CreateOrderHandler(IAppDbContext db) => _db = db;

    public async Task<OrderDto> Handle(CreateOrderCommand request, CancellationToken cancellationToken)
    {
        var order = new Order(request.CustomerName);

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
