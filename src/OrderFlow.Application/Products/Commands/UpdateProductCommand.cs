using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Common.Interfaces;
using OrderFlow.Application.Products.Queries;
using OrderFlow.Domain.Exceptions;

namespace OrderFlow.Application.Products.Commands;

public record UpdateProductCommand(int Id, string Name, string Sku, decimal Price, int StockQuantity)
    : IRequest<ProductDto>;

public class UpdateProductHandler : IRequestHandler<UpdateProductCommand, ProductDto>
{
    private readonly IAppDbContext _db;

    public UpdateProductHandler(IAppDbContext db) => _db = db;

    public async Task<ProductDto> Handle(UpdateProductCommand request, CancellationToken cancellationToken)
    {
        var product = await _db.Products
            .FirstOrDefaultAsync(p => p.Id == request.Id, cancellationToken)
            ?? throw new DomainException($"Product {request.Id} not found.");

        product.Update(request.Name, request.Sku, request.Price, request.StockQuantity);

        await _db.SaveChangesAsync(cancellationToken);

        return new ProductDto(product.Id, product.Name, product.Sku, product.Price, product.StockQuantity);
    }
}

public class UpdateProductValidator : AbstractValidator<UpdateProductCommand>
{
    public UpdateProductValidator()
    {
        RuleFor(x => x.Id).GreaterThan(0);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(120);
        RuleFor(x => x.Sku).NotEmpty().MaximumLength(40);
        RuleFor(x => x.Price).GreaterThanOrEqualTo(0);
        RuleFor(x => x.StockQuantity).GreaterThanOrEqualTo(0);
    }
}
