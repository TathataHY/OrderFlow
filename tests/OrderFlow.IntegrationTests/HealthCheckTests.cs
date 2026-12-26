using System.Net.Http.Json;

namespace OrderFlow.IntegrationTests;

public class HealthCheckTests : IClassFixture<OrderFlowWebAppFactory>
{
    private readonly OrderFlowWebAppFactory _factory;

    public HealthCheckTests(OrderFlowWebAppFactory factory) => _factory = factory;

    [Fact]
    public async Task Health_ReturnsHealthy()
    {
        var client = _factory.CreateClient();

        var response = await client.GetAsync("/health");

        response.EnsureSuccessStatusCode();
        var body = await response.Content.ReadFromJsonAsync<HealthResponse>(ApiHelpers.Json);
        Assert.Equal("Healthy", body!.Status);
    }

    private record HealthResponse(string Status);
}
