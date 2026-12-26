using System.Net;
using System.Text.Json;
using FluentValidation;
using OrderFlow.Domain.Exceptions;

namespace OrderFlow.Api.Middleware;

/// <summary>
/// Translates domain and validation errors into RFC-7807 problem+json responses,
/// keeping a legacy <c>errors</c> array so existing clients keep working.
/// </summary>
public class ExceptionHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;

    public ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (ValidationException ex)
        {
            await WriteProblem(context, HttpStatusCode.BadRequest, "Validation failed",
                ex.Errors.Select(e => e.ErrorMessage).ToArray());
        }
        catch (DomainException ex)
        {
            await WriteProblem(context, HttpStatusCode.BadRequest, "Request could not be processed",
                new[] { ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception");
            await WriteProblem(context, HttpStatusCode.InternalServerError, "Unexpected error",
                new[] { "An unexpected error occurred." });
        }
    }

    private static async Task WriteProblem(HttpContext context, HttpStatusCode status, string title, string[] errors)
    {
        context.Response.ContentType = "application/problem+json";
        context.Response.StatusCode = (int)status;

        var problem = new
        {
            type = $"https://httpstatuses.io/{(int)status}",
            title,
            status = (int)status,
            detail = errors.FirstOrDefault(),
            traceId = context.TraceIdentifier,
            errors // legacy extension member, kept for existing clients
        };

        await context.Response.WriteAsync(JsonSerializer.Serialize(problem));
    }
}
