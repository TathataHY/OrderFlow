namespace OrderFlow.Application.Products.Queries;

public record ProductDto(int Id, string Name, string Sku, decimal Price, int StockQuantity);
