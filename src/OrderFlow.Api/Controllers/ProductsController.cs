using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OrderFlow.Api.Common;
using OrderFlow.Application.Common.Models;
using OrderFlow.Application.Products.Commands;
using OrderFlow.Application.Products.Queries;

namespace OrderFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ProductsController : ControllerBase
{
    private readonly IMediator _mediator;

    public ProductsController(IMediator mediator) => _mediator = mediator;

    /// <summary>List products (paged). Optional ?search= filters by name or SKU.</summary>
    [HttpGet]
    public async Task<ActionResult<PagedResult<ProductDto>>> Get(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? search = null)
        => Ok(await _mediator.Send(new GetProductsQuery(page, pageSize, search)));

    /// <summary>Download every product (optionally filtered) as a CSV file.</summary>
    [HttpGet("export.csv")]
    public async Task<IActionResult> Export([FromQuery] string? search = null)
    {
        var products = await _mediator.Send(new ExportProductsQuery(search));
        var csv = Csv.Build(
            new[] { "Id", "Name", "SKU", "Price", "Stock" },
            products.Select(p => new object?[] { p.Id, p.Name, p.Sku, p.Price, p.StockQuantity }));
        return File(csv, "text/csv", "products.csv");
    }

    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<ActionResult<ProductDto>> Create(CreateProductCommand command)
    {
        var product = await _mediator.Send(command);
        return CreatedAtAction(nameof(Get), new { id = product.Id }, product);
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id:int}")]
    public async Task<ActionResult<ProductDto>> Update(int id, UpdateProductCommand command)
    {
        if (id != command.Id)
            return BadRequest(new { errors = new[] { "Route id and body id do not match." } });

        return Ok(await _mediator.Send(command));
    }
}
