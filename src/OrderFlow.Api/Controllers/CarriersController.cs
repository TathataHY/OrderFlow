using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OrderFlow.Application.Carriers.Commands;
using OrderFlow.Application.Carriers.Queries;

namespace OrderFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CarriersController : ControllerBase
{
    private readonly IMediator _mediator;

    public CarriersController(IMediator mediator) => _mediator = mediator;

    /// <summary>All transport carriers, with their active (in-transit) shipment counts.</summary>
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<CarrierDto>>> Get()
        => Ok(await _mediator.Send(new GetCarriersQuery()));

    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<ActionResult<CarrierDto>> Create(CreateCarrierCommand command)
    {
        var carrier = await _mediator.Send(command);
        return CreatedAtAction(nameof(Get), new { id = carrier.Id }, carrier);
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id:int}")]
    public async Task<ActionResult<CarrierDto>> Update(int id, UpdateCarrierCommand command)
    {
        if (id != command.Id)
            return BadRequest(new { errors = new[] { "Route id and body id do not match." } });

        return Ok(await _mediator.Send(command));
    }
}
