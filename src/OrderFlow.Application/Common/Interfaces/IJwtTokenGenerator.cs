using OrderFlow.Domain.Entities;

namespace OrderFlow.Application.Common.Interfaces;

/// <summary>
/// Issues a signed JWT for an authenticated user.
/// Implemented in Infrastructure (reads the signing key from configuration).
/// </summary>
public interface IJwtTokenGenerator
{
    string GenerateToken(User user);
}
