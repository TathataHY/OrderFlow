using Microsoft.AspNetCore.SignalR;
using OrderFlow.Application.Common.Interfaces;

namespace OrderFlow.Api.Realtime;

/// <summary>SignalR hub that broadcasts order changes to all connected clients.</summary>
public class OrdersHub : Hub { }

/// <summary>Broadcasts order changes through <see cref="OrdersHub"/>.</summary>
public class SignalROrderNotifier : IOrderNotifier
{
    private readonly IHubContext<OrdersHub> _hub;

    public SignalROrderNotifier(IHubContext<OrdersHub> hub) => _hub = hub;

    public Task OrderChanged(int orderId, string status, string action, CancellationToken cancellationToken = default)
        => _hub.Clients.All.SendAsync("orderChanged", new { orderId, status, action }, cancellationToken);
}
