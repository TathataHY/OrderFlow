using MediatR;
using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Common.Interfaces;

namespace OrderFlow.Application.Products.Queries;

/// <summary>Returns every product (optionally filtered) for CSV export — no paging.</summary>
public record ExportProductsQuery(string? Search = null) : IRequest<IReadOnlyList<ProductDto>>;

public class ExportProductsHandler : IRequestHandler<ExportProductsQuery, IReadOnlyList<ProductDto>>
{
    private readonly IAppDbContext _db;

    public ExportProductsHandler(IAppDbContext db) => _db = db;

    public async Task<IReadOnlyList<ProductDto>> Handle(ExportProductsQuery request, CancellationToken cancellationToken)
    {
        var query = _db.Products.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var term = request.Search.Trim().ToLower();
            query = query.Where(p => p.Name.ToLower().Contains(term) || p.Sku.ToLower().Contains(term));
        }

        return await query
            .OrderBy(p => p.Name)
            .Select(p => new ProductDto(p.Id, p.Name, p.Sku, p.Price, p.StockQuantity))
            .ToListAsync(cancellationToken);
    }
}
