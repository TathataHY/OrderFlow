using OrderFlow.Application.Common.Interfaces;
using OrderFlow.Domain.Entities;

namespace OrderFlow.Infrastructure.Persistence;

public static class DbSeeder
{
    public static async Task SeedAsync(AppDbContext db, IPasswordHasher passwordHasher)
    {
        if (!db.Products.Any())
        {
            db.Products.AddRange(
                new Product("Laptop Stand", "ACC-001", 51.25m, 40),
                new Product("Wireless Mouse", "ACC-002", 18.90m, 120),
                new Product("Mechanical Keyboard", "ACC-003", 79.00m, 25),
                new Product("USB-C Hub", "ACC-004", 34.50m, 60));
        }

        // Demo account so the protected (write) endpoints can be exercised.
        if (!db.Users.Any())
        {
            db.Users.Add(new User("demo", passwordHasher.Hash("demo12345"), "Admin"));
        }

        await db.SaveChangesAsync();
    }
}
