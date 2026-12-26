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

        if (!db.Customers.Any())
        {
            db.Customers.AddRange(
                new Customer("Acme Corp", "orders@acme.example", "+56 2 2345 6789"),
                new Customer("Beltran Cafe", "hola@beltrancafe.example", "+56 9 8765 4321"),
                new Customer("Delta Logistics", "compras@deltalog.example", null),
                new Customer("Nova Studio", "hi@novastudio.example", "+56 9 1122 3344"));
        }

        // Carriers (transport partners) that deliver shipped orders. The brand color
        // lets the UI render each as a badge, so a partner reads as a distinct brand.
        if (!db.Carriers.Any())
        {
            db.Carriers.AddRange(
                new Carrier("Andes Express", "ANDEX", "#2563eb"),
                new Carrier("Pacifico Cargo", "PACAR", "#0d9488"),
                new Carrier("TransArica", "TRARI", "#d97706"),
                new Carrier("Nortex Logistics", "NRTX", "#7c3aed"));
        }

        // Demo accounts so the protected (write) endpoints can be exercised, and the
        // Admin/Viewer role split can be seen: demo = Admin (full access), viewer = read-only.
        if (!db.Users.Any())
        {
            db.Users.Add(new User("demo", passwordHasher.Hash("demo12345"), "Admin"));
            db.Users.Add(new User("viewer", passwordHasher.Hash("viewer12345"), "Viewer"));
        }

        await db.SaveChangesAsync();
    }
}
