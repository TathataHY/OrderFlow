using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OrderFlow.Api.Common;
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

    /// <summary>Download orders (optionally filtered by status and date range) as a CSV file.</summary>
    [HttpGet("export.csv")]
    public async Task<IActionResult> Export(
        [FromQuery] string? status = null,
        [FromQuery] DateTime? from = null,
        [FromQuery] DateTime? to = null)
    {
        var orders = await _mediator.Send(new ExportOrdersQuery(status, from, to));
        var csv = Csv.Build(
            new[] { "Id", "Customer", "Date", "Status", "Items", "Total" },
            orders.Select(o => new object?[]
            {
                o.Id, o.CustomerName, o.CreatedAtUtc, o.Status, o.Items.Sum(i => i.Quantity), o.Total
            }));
        return File(csv, "text/csv", "orders.csv");
    }

    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<ActionResult<OrderDto>> Create(CreateOrderCommand command)
    {
        var order = await _mediator.Send(command);
        return CreatedAtAction(nameof(GetById), new { id = order.Id }, order);
    }

    [Authorize(Roles = "Admin")]
    [HttpPost("{id:int}/cancel")]
    public async Task<ActionResult<OrderDto>> Cancel(int id)
        => Ok(await _mediator.Send(new CancelOrderCommand(id)));

    /// <summary>Ship an order through a carrier. Body: { "carrierId": 1 }.</summary>
    [Authorize(Roles = "Admin")]
    [HttpPost("{id:int}/ship")]
    public async Task<ActionResult<OrderDto>> Ship(int id, [FromBody] ShipRequest body)
        => Ok(await _mediator.Send(new ShipOrderCommand(id, body.CarrierId)));

    public record ShipRequest(int CarrierId);
}
