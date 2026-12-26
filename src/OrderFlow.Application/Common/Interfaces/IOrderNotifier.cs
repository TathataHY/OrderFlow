namespace OrderFlow.Application.Common.Interfaces;

/// <summary>
/// Pushes order changes to connected clients in real time. Implemented in the
/// API with SignalR; the Application layer depends only on this abstraction.
/// </summary>
public interface IOrderNotifier
{
    Task OrderChanged(int orderId, string status, string action, CancellationToken cancellationToken = default);
}
