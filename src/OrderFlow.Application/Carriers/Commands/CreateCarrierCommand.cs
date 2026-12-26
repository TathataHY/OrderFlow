using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Carriers.Queries;
using OrderFlow.Application.Common.Interfaces;
using OrderFlow.Domain.Entities;
using OrderFlow.Domain.Exceptions;

namespace OrderFlow.Application.Carriers.Commands;

public record CreateCarrierCommand(string Name, string Code, string? Color) : IRequest<CarrierDto>;

public class CreateCarrierHandler : IRequestHandler<CreateCarrierCommand, CarrierDto>
{
    private readonly IAppDbContext _db;

    public CreateCarrierHandler(IAppDbContext db) => _db = db;

    public async Task<CarrierDto> Handle(CreateCarrierCommand request, CancellationToken cancellationToken)
    {
        var code = request.Code.Trim().ToUpperInvariant();
        if (await _db.Carriers.AnyAsync(c => c.Code == code, cancellationToken))
            throw new DomainException($"A carrier with code '{code}' already exists.");

        var carrier = new Carrier(request.Name, request.Code, request.Color);
        _db.Carriers.Add(carrier);
        await _db.SaveChangesAsync(cancellationToken);

        return new CarrierDto(carrier.Id, carrier.Name, carrier.Code, carrier.Color, 0);
    }
}

public class CreateCarrierValidator : AbstractValidator<CreateCarrierCommand>
{
    public CreateCarrierValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(120);
        RuleFor(x => x.Code).NotEmpty().MaximumLength(20);
    }
}
