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

    /// <summary>
    /// Aggregated KPIs: totals, revenue, orders-by-status, low stock and revenue-by-day.
    /// Optional ?from=&amp;to= (yyyy-MM-dd) scope the order figures to a date range.
    /// </summary>
    [HttpGet]
    public async Task<ActionResult<DashboardDto>> Get(
        [FromQuery] int days = 14,
        [FromQuery] DateTime? from = null,
        [FromQuery] DateTime? to = null)
        => Ok(await _mediator.Send(new GetDashboardQuery(Days: days, From: from, To: to)));
}
