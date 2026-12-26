using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OrderFlow.Application.Common.Models;
using OrderFlow.Application.Customers.Commands;
using OrderFlow.Application.Customers.Queries;

namespace OrderFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CustomersController : ControllerBase
{
    private readonly IMediator _mediator;

    public CustomersController(IMediator mediator) => _mediator = mediator;

    /// <summary>List customers (paged). Optional ?search= filters by name or email.</summary>
    [HttpGet]
    public async Task<ActionResult<PagedResult<CustomerDto>>> Get(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? search = null)
        => Ok(await _mediator.Send(new GetCustomersQuery(page, pageSize, search)));

    /// <summary>A single customer with their order history.</summary>
    [HttpGet("{id:int}")]
    public async Task<ActionResult<CustomerDetailDto>> GetById(int id)
    {
        var customer = await _mediator.Send(new GetCustomerByIdQuery(id));
        return customer is null ? NotFound() : Ok(customer);
    }

    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<ActionResult<CustomerDto>> Create(CreateCustomerCommand command)
    {
        var customer = await _mediator.Send(command);
        return CreatedAtAction(nameof(GetById), new { id = customer.Id }, customer);
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id:int}")]
    public async Task<ActionResult<CustomerDto>> Update(int id, UpdateCustomerCommand command)
    {
        if (id != command.Id)
            return BadRequest(new { errors = new[] { "Route id and body id do not match." } });

        return Ok(await _mediator.Send(command));
    }
}
