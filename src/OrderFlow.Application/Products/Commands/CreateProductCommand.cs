using FluentValidation;
using MediatR;
using OrderFlow.Application.Common.Interfaces;
using OrderFlow.Application.Products.Queries;
using OrderFlow.Domain.Entities;

namespace OrderFlow.Application.Products.Commands;

public record CreateProductCommand(string Name, string Sku, decimal Price, int StockQuantity)
    : IRequest<ProductDto>;

public class CreateProductHandler : IRequestHandler<CreateProductCommand, ProductDto>
{
    private readonly IAppDbContext _db;

    public CreateProductHandler(IAppDbContext db) => _db = db;

    public async Task<ProductDto> Handle(CreateProductCommand request, CancellationToken cancellationToken)
    {
        var product = new Product(request.Name, request.Sku, request.Price, request.StockQuantity);

        _db.Products.Add(product);
        await _db.SaveChangesAsync(cancellationToken);

        return new ProductDto(product.Id, product.Name, product.Sku, product.Price, product.StockQuantity);
    }
}

public class CreateProductValidator : AbstractValidator<CreateProductCommand>
{
    public CreateProductValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(120);
        RuleFor(x => x.Sku).NotEmpty().MaximumLength(40);
        RuleFor(x => x.Price).GreaterThanOrEqualTo(0);
        RuleFor(x => x.StockQuantity).GreaterThanOrEqualTo(0);
    }
}
