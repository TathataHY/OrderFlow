using MediatR;
using Microsoft.AspNetCore.Mvc;
using OrderFlow.Application.Dashboard.Queries;

namespace OrderFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DashboardController : ControllerBase
{
    private readonly IMediator _mediator;

    public DashboardController(IMediator mediator) => _mediator = mediator;

    /// <summary>Aggregated KPIs: totals, revenue, orders-by-status, low stock and revenue-by-day.</summary>
    [HttpGet]
    public async Task<ActionResult<DashboardDto>> Get()
        => Ok(await _mediator.Send(new GetDashboardQuery()));
}
