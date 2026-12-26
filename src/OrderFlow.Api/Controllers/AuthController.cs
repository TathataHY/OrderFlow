using MediatR;
using Microsoft.AspNetCore.Mvc;
using OrderFlow.Application.Auth.Commands;

namespace OrderFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IMediator _mediator;

    public AuthController(IMediator mediator) => _mediator = mediator;

    /// <summary>Exchange username/password for a JWT. Demo account: demo / demo12345.</summary>
    [HttpPost("login")]
    public async Task<ActionResult<AuthResult>> Login(LoginCommand command)
        => Ok(await _mediator.Send(command));
}
