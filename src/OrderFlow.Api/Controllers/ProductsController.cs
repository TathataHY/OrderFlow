using MediatR;
using Microsoft.AspNetCore.Mvc;
using OrderFlow.Application.Products.Commands;
using OrderFlow.Application.Products.Queries;

namespace OrderFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ProductsController : ControllerBase
{
    private readonly IMediator _mediator;

    public ProductsController(IMediator mediator) => _mediator = mediator;

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<ProductDto>>> Get()
        => Ok(await _mediator.Send(new GetProductsQuery()));

    [HttpPost]
    public async Task<ActionResult<ProductDto>> Create(CreateProductCommand command)
    {
        var product = await _mediator.Send(command);
        return CreatedAtAction(nameof(Get), new { id = product.Id }, product);
    }
}
