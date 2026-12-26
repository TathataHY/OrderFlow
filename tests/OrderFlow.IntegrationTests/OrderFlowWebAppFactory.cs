using System.Data.Common;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OrderFlow.Infrastructure.Persistence;

namespace OrderFlow.IntegrationTests;

/// <summary>
/// Boots the real API in-memory (TestServer) but swaps PostgreSQL for a private
/// SQLite in-memory database kept alive for the lifetime of the factory, so each
/// test class runs against a fresh, seeded schema built from the EF model.
/// </summary>
public class OrderFlowWebAppFactory : WebApplicationFactory<Program>
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");

        builder.ConfigureServices(services =>
        {
            // Drop the app's Npgsql DbContext registrations. EF Core 9 applies EVERY
            // registered IDbContextOptionsConfiguration<AppDbContext>, so the Npgsql one
            // must be removed too or both providers end up configured on the same context.
            var toRemove = services.Where(d =>
                d.ServiceType == typeof(DbContextOptions<AppDbContext>) ||
                d.ServiceType == typeof(DbContextOptions) ||
                d.ServiceType == typeof(AppDbContext) ||
                (d.ServiceType.IsGenericType &&
                 d.ServiceType.GetGenericTypeDefinition() == typeof(DbContextOptions<>)) ||
                d.ServiceType.Name.StartsWith("IDbContextOptionsConfiguration", StringComparison.Ordinal) ||
                d.ServiceType.FullName?.Contains("Npgsql", StringComparison.Ordinal) == true ||
                d.ImplementationType?.FullName?.Contains("Npgsql", StringComparison.Ordinal) == true)
                .ToList();
            foreach (var d in toRemove)
                services.Remove(d);

            // One shared, open SQLite in-memory connection for the whole factory.
            services.AddSingleton<DbConnection>(_ =>
            {
                var connection = new SqliteConnection("DataSource=:memory:");
                connection.Open();
                return connection;
            });

            services.AddDbContext<AppDbContext>((sp, options) =>
                options.UseSqlite(sp.GetRequiredService<DbConnection>()));
        });
    }
}
