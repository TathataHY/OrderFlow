using NetArchTest.Rules;
using OrderFlow.Application.Common.Interfaces;
using OrderFlow.Domain.Entities;
using OrderFlow.Infrastructure.Persistence;
using Xunit;

namespace OrderFlow.UnitTests.Architecture;

/// <summary>
/// Enforces the Clean Architecture dependency rule: dependencies point inward
/// (Api → Infrastructure → Application → Domain), never the other way around.
/// </summary>
public class ArchitectureTests
{
    private const string Application = "OrderFlow.Application";
    private const string Infrastructure = "OrderFlow.Infrastructure";
    private const string Api = "OrderFlow.Api";

    [Fact]
    public void Domain_ShouldNotDependOn_OuterLayers()
    {
        var result = Types.InAssembly(typeof(Order).Assembly)
            .Should()
            .NotHaveDependencyOnAny(Application, Infrastructure, Api)
            .GetResult();

        Assert.True(result.IsSuccessful, Describe(result));
    }

    [Fact]
    public void Domain_ShouldNotDependOn_EntityFrameworkOrMediatR()
    {
        var result = Types.InAssembly(typeof(Order).Assembly)
            .Should()
            .NotHaveDependencyOnAny("Microsoft.EntityFrameworkCore", "MediatR")
            .GetResult();

        Assert.True(result.IsSuccessful, Describe(result));
    }

    [Fact]
    public void Application_ShouldNotDependOn_Infrastructure()
    {
        var result = Types.InAssembly(typeof(IAppDbContext).Assembly)
            .Should()
            .NotHaveDependencyOn(Infrastructure)
            .GetResult();

        Assert.True(result.IsSuccessful, Describe(result));
    }

    [Fact]
    public void Application_ShouldNotDependOn_Api()
    {
        var result = Types.InAssembly(typeof(IAppDbContext).Assembly)
            .Should()
            .NotHaveDependencyOn(Api)
            .GetResult();

        Assert.True(result.IsSuccessful, Describe(result));
    }

    [Fact]
    public void Infrastructure_ShouldNotDependOn_Api()
    {
        var result = Types.InAssembly(typeof(AppDbContext).Assembly)
            .Should()
            .NotHaveDependencyOn(Api)
            .GetResult();

        Assert.True(result.IsSuccessful, Describe(result));
    }

    private static string Describe(TestResult result) =>
        result.IsSuccessful
            ? string.Empty
            : "Offending types: " + string.Join(", ", result.FailingTypeNames ?? Array.Empty<string>());
}
