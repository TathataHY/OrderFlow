using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Auth.Commands;
using OrderFlow.Application.Common.Interfaces;
using OrderFlow.Domain.Entities;
using OrderFlow.Domain.Exceptions;
using OrderFlow.Infrastructure.Persistence;
using OrderFlow.Infrastructure.Security;
using Xunit;

namespace OrderFlow.UnitTests.Application;

public class LoginHandlerTests
{
    private sealed class FakeTokenGenerator : IJwtTokenGenerator
    {
        public string GenerateToken(User user) => $"token-for-{user.Username}";
    }

    private static AppDbContext NewInMemoryDb()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        return new AppDbContext(options);
    }

    private static async Task<AppDbContext> SeededDb(IPasswordHasher hasher)
    {
        var db = NewInMemoryDb();
        db.Users.Add(new User("demo", hasher.Hash("demo12345"), "Admin"));
        await db.SaveChangesAsync();
        return db;
    }

    [Fact]
    public async Task Handle_WithValidCredentials_ReturnsToken()
    {
        var hasher = new Pbkdf2PasswordHasher();
        await using var db = await SeededDb(hasher);

        var result = await new LoginHandler(db, hasher, new FakeTokenGenerator())
            .Handle(new LoginCommand("demo", "demo12345"), CancellationToken.None);

        Assert.Equal("demo", result.Username);
        Assert.Equal("Admin", result.Role);
        Assert.Equal("token-for-demo", result.Token);
    }

    [Fact]
    public async Task Handle_WithWrongPassword_Throws()
    {
        var hasher = new Pbkdf2PasswordHasher();
        await using var db = await SeededDb(hasher);

        await Assert.ThrowsAsync<DomainException>(() =>
            new LoginHandler(db, hasher, new FakeTokenGenerator())
                .Handle(new LoginCommand("demo", "wrong"), CancellationToken.None));
    }

    [Fact]
    public async Task Handle_WithUnknownUser_Throws()
    {
        var hasher = new Pbkdf2PasswordHasher();
        await using var db = await SeededDb(hasher);

        await Assert.ThrowsAsync<DomainException>(() =>
            new LoginHandler(db, hasher, new FakeTokenGenerator())
                .Handle(new LoginCommand("nobody", "demo12345"), CancellationToken.None));
    }
}
