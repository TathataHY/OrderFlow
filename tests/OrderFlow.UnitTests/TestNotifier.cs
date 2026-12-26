using OrderFlow.Application.Common.Interfaces;

namespace OrderFlow.UnitTests;

/// <summary>A no-op <see cref="IOrderNotifier"/> for handler unit tests.</summary>
public sealed class TestNotifier : IOrderNotifier
{
    public static readonly TestNotifier Instance = new();

    public Task OrderChanged(int orderId, string status, string action, CancellationToken cancellationToken = default)
        => Task.CompletedTask;
}
