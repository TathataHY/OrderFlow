using System.Net;
using System.Text.Json;
using FluentValidation;
using OrderFlow.Domain.Exceptions;

namespace OrderFlow.Api.Middleware;

/// <summary>
/// Translates domain and validation errors into clean JSON responses
/// so controllers stay thin and consistent.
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
            await WriteError(context, HttpStatusCode.BadRequest, ex.Errors.Select(e => e.ErrorMessage));
        }
        catch (DomainException ex)
        {
            await WriteError(context, HttpStatusCode.BadRequest, new[] { ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception");
            await WriteError(context, HttpStatusCode.InternalServerError, new[] { "An unexpected error occurred." });
        }
    }

    private static async Task WriteError(HttpContext context, HttpStatusCode status, IEnumerable<string> errors)
    {
        context.Response.ContentType = "application/json";
        context.Response.StatusCode = (int)status;
        var payload = JsonSerializer.Serialize(new { errors });
        await context.Response.WriteAsync(payload);
    }
}
