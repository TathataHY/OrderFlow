using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Carriers.Queries;
using OrderFlow.Application.Common.Interfaces;
using OrderFlow.Domain.Enums;
using OrderFlow.Domain.Exceptions;

namespace OrderFlow.Application.Carriers.Commands;

public record UpdateCarrierCommand(int Id, string Name, string Code, string? Color) : IRequest<CarrierDto>;

public class UpdateCarrierHandler : IRequestHandler<UpdateCarrierCommand, CarrierDto>
{
    private readonly IAppDbContext _db;

    public UpdateCarrierHandler(IAppDbContext db) => _db = db;

    public async Task<CarrierDto> Handle(UpdateCarrierCommand request, CancellationToken cancellationToken)
    {
        var carrier = await _db.Carriers.FirstOrDefaultAsync(c => c.Id == request.Id, cancellationToken)
            ?? throw new DomainException($"Carrier {request.Id} not found.");

        var code = request.Code.Trim().ToUpperInvariant();
        if (await _db.Carriers.AnyAsync(c => c.Code == code && c.Id != request.Id, cancellationToken))
            throw new DomainException($"A carrier with code '{code}' already exists.");

        carrier.Rename(request.Name);
        carrier.SetCode(request.Code);
        carrier.SetColor(request.Color);
        await _db.SaveChangesAsync(cancellationToken);

        var active = await _db.Shipments
            .CountAsync(s => s.CarrierId == carrier.Id && s.Status == ShipmentStatus.InTransit, cancellationToken);

        return new CarrierDto(carrier.Id, carrier.Name, carrier.Code, carrier.Color, active);
    }
}

public class UpdateCarrierValidator : AbstractValidator<UpdateCarrierCommand>
{
    public UpdateCarrierValidator()
    {
        RuleFor(x => x.Id).GreaterThan(0);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(120);
        RuleFor(x => x.Code).NotEmpty().MaximumLength(20);
    }
}
