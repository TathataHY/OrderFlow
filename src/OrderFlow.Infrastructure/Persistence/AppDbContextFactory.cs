using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace OrderFlow.Infrastructure.Persistence;

/// <summary>
/// Used by the EF Core CLI (design time) to create migrations without
/// starting the API. The connection string here is only used for tooling.
/// </summary>
public class AppDbContextFactory : IDesignTimeDbContextFactory<AppDbContext>
{
    public AppDbContext CreateDbContext(string[] args)
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlServer(
                "Server=localhost,1433;Database=OrderFlow;User Id=sa;Password=Your_strong_Pass123;TrustServerCertificate=True;Encrypt=False")
            .Options;

        return new AppDbContext(options);
    }
}
