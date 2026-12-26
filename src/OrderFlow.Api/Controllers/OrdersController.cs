using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OrderFlow.Application.Common.Models;
using OrderFlow.Application.Orders.Commands;
using OrderFlow.Application.Orders.Queries;

namespace OrderFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class OrdersController : ControllerBase
{
    private readonly IMediator _mediator;

    public OrdersController(IMediator mediator) => _mediator = mediator;

    /// <summary>List orders (paged). Optional ?status=Pending|Confirmed|Shipped|Cancelled.</summary>
    [HttpGet]
    public async Task<ActionResult<PagedResult<OrderDto>>> Get(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? status = null)
        => Ok(await _mediator.Send(new GetOrdersQuery(page, pageSize, status)));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<OrderDto>> GetById(int id)
    {
        var order = await _mediator.Send(new GetOrderByIdQuery(id));
        return order is null ? NotFound() : Ok(order);
    }

    [Authorize]
    [HttpPost]
    public async Task<ActionResult<OrderDto>> Create(CreateOrderCommand command)
    {
        var order = await _mediator.Send(command);
        return CreatedAtAction(nameof(GetById), new { id = order.Id }, order);
    }

    [Authorize]
    [HttpPost("{id:int}/cancel")]
    public async Task<ActionResult<OrderDto>> Cancel(int id)
        => Ok(await _mediator.Send(new CancelOrderCommand(id)));

    [Authorize]
    [HttpPost("{id:int}/ship")]
    public async Task<ActionResult<OrderDto>> Ship(int id)
        => Ok(await _mediator.Send(new ShipOrderCommand(id)));
}
