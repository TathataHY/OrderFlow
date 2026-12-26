using MediatR;
using Microsoft.EntityFrameworkCore;
using OrderFlow.Application.Common.Interfaces;
using OrderFlow.Application.Orders;
using OrderFlow.Domain.Enums;

namespace OrderFlow.Application.Customers.Queries;

/// <summary>Returns a customer with their order history, or null if not found.</summary>
public record GetCustomerByIdQuery(int Id) : IRequest<CustomerDetailDto?>;

public class GetCustomerByIdHandler : IRequestHandler<GetCustomerByIdQuery, CustomerDetailDto?>
{
    private readonly IAppDbContext _db;

    public GetCustomerByIdHandler(IAppDbContext db) => _db = db;

    public async Task<CustomerDetailDto?> Handle(GetCustomerByIdQuery request, CancellationToken cancellationToken)
    {
        var customer = await _db.Customers.AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == request.Id, cancellationToken);

        if (customer is null)
            return null;

        var orders = await _db.Orders.AsNoTracking()
            .Include(o => o.Items)
            .Where(o => o.CustomerId == request.Id)
            .OrderByDescending(o => o.CreatedAtUtc)
            .ToListAsync(cancellationToken);

        var totalSpent = orders.Where(o => o.Status != OrderStatus.Cancelled).Sum(o => o.Total);

        return new CustomerDetailDto(
            customer.Id,
            customer.Name,
            customer.Email,
            customer.Phone,
            customer.CreatedAtUtc,
            orders.Count,
            totalSpent,
            orders.Select(o => o.ToDto()).ToList());
    }
}
