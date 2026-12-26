namespace OrderFlow.Application.Common.Interfaces;

/// <summary>
/// Hashes and verifies passwords. Implemented in Infrastructure so the
/// Application layer stays free of crypto/framework dependencies.
/// </summary>
public interface IPasswordHasher
{
    string Hash(string password);
    bool Verify(string password, string passwordHash);
}
