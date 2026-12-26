using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OrderFlow.Application.Common.Models;
using OrderFlow.Application.Shipments.Commands;
using OrderFlow.Application.Shipments.Queries;

namespace OrderFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ShipmentsController : ControllerBase
{
    private readonly IMediator _mediator;

    public ShipmentsController(IMediator mediator) => _mediator = mediator;

    /// <summary>List shipments (paged). Optional ?status=InTransit|Delivered|Failed and ?carrierId=.</summary>
    [HttpGet]
    public async Task<ActionResult<PagedResult<ShipmentDto>>> Get(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? status = null,
        [FromQuery] int? carrierId = null)
        => Ok(await _mediator.Send(new GetShipmentsQuery(page, pageSize, status, carrierId)));

    /// <summary>The shipment for an order, or 404 if the order has not been shipped.</summary>
    [HttpGet("by-order/{orderId:int}")]
    public async Task<ActionResult<ShipmentDto>> GetByOrder(int orderId)
    {
        var shipment = await _mediator.Send(new GetShipmentByOrderIdQuery(orderId));
        return shipment is null ? NotFound() : Ok(shipment);
    }

    [Authorize(Roles = "Admin")]
    [HttpPost("{id:int}/deliver")]
    public async Task<ActionResult<ShipmentDto>> Deliver(int id)
        => Ok(await _mediator.Send(new DeliverShipmentCommand(id)));

    [Authorize(Roles = "Admin")]
    [HttpPost("{id:int}/fail")]
    public async Task<ActionResult<ShipmentDto>> Fail(int id)
        => Ok(await _mediator.Send(new FailShipmentCommand(id)));
}
