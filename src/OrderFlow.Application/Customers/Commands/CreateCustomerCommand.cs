using FluentValidation;
using MediatR;
using OrderFlow.Application.Common.Interfaces;
using OrderFlow.Application.Customers.Queries;
using OrderFlow.Domain.Entities;

namespace OrderFlow.Application.Customers.Commands;

public record CreateCustomerCommand(string Name, string? Email, string? Phone) : IRequest<CustomerDto>;

public class CreateCustomerHandler : IRequestHandler<CreateCustomerCommand, CustomerDto>
{
    private readonly IAppDbContext _db;

    public CreateCustomerHandler(IAppDbContext db) => _db = db;

    public async Task<CustomerDto> Handle(CreateCustomerCommand request, CancellationToken cancellationToken)
    {
        var customer = new Customer(request.Name, request.Email, request.Phone);
        _db.Customers.Add(customer);
        await _db.SaveChangesAsync(cancellationToken);

        return new CustomerDto(customer.Id, customer.Name, customer.Email, customer.Phone,
            customer.CreatedAtUtc, 0, 0m);
    }
}

public class CreateCustomerValidator : AbstractValidator<CreateCustomerCommand>
{
    public CreateCustomerValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(120);
        RuleFor(x => x.Email).MaximumLength(160).EmailAddress()
            .When(x => !string.IsNullOrWhiteSpace(x.Email));
        RuleFor(x => x.Phone).MaximumLength(40);
    }
}
