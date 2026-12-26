using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Common.Interfaces;
using OrderFlow.Application.Customers.Queries;
using OrderFlow.Domain.Enums;
using OrderFlow.Domain.Exceptions;

namespace OrderFlow.Application.Customers.Commands;

public record UpdateCustomerCommand(int Id, string Name, string? Email, string? Phone) : IRequest<CustomerDto>;

public class UpdateCustomerHandler : IRequestHandler<UpdateCustomerCommand, CustomerDto>
{
    private readonly IAppDbContext _db;

    public UpdateCustomerHandler(IAppDbContext db) => _db = db;

    public async Task<CustomerDto> Handle(UpdateCustomerCommand request, CancellationToken cancellationToken)
    {
        var customer = await _db.Customers.FirstOrDefaultAsync(c => c.Id == request.Id, cancellationToken)
            ?? throw new DomainException($"Customer {request.Id} not found.");

        customer.Rename(request.Name);
        customer.SetContact(request.Email, request.Phone);
        await _db.SaveChangesAsync(cancellationToken);

        var orders = await _db.Orders.AsNoTracking()
            .Include(o => o.Items)
            .Where(o => o.CustomerId == customer.Id && o.Status != OrderStatus.Cancelled)
            .ToListAsync(cancellationToken);

        return new CustomerDto(customer.Id, customer.Name, customer.Email, customer.Phone,
            customer.CreatedAtUtc, orders.Count, orders.Sum(o => o.Total));
    }
}

public class UpdateCustomerValidator : AbstractValidator<UpdateCustomerCommand>
{
    public UpdateCustomerValidator()
    {
        RuleFor(x => x.Id).GreaterThan(0);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(120);
        RuleFor(x => x.Email).MaximumLength(160).EmailAddress()
            .When(x => !string.IsNullOrWhiteSpace(x.Email));
        RuleFor(x => x.Phone).MaximumLength(40);
    }
}
