using System.Security.Claims;
using APITestPilot.Application.Features.Specs.Commands;
using APITestPilot.Application.Features.Specs.DTOs;
using APITestPilot.RateLimiting;
using FluentValidation;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace APITestPilot.Controllers;

[ApiController]
[Route("api/[controller]")]
[Produces("application/json")]
[Authorize]
public class SpecsController : ControllerBase
{
    private readonly ISender _sender;
    private readonly ILogger<SpecsController> _logger;

    public SpecsController(ISender sender, ILogger<SpecsController> logger)
    {
        _sender = sender;
        _logger = logger;
    }

    /// <summary>
    /// Ingests an OpenAPI/Swagger specification from an uploaded file or a public HTTPS URL.
    /// </summary>
    /// <param name="request">Form payload containing either a specification file (.json, .yaml, .yml) or a public HTTPS URL.</param>
    /// <param name="force">When true, bypasses per-user content-hash deduplication and creates a fresh specification entry.</param>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>Parsed specification metadata, endpoints summary, and security schemes.</returns>
    /// <response code="200">Specification ingested, validated, and persisted.</response>
    /// <response code="400">Validation or OpenAPI parsing failed.</response>
    /// <response code="401">Unauthorized — missing or invalid JWT token.</response>
    /// <response code="500">Unexpected server error during ingestion.</response>
    [EnableRateLimiting(ApiRateLimitingPolicies.ApiGeneral)]
    [HttpPost("ingest")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(5_500_000)]
    [RequestFormLimits(MultipartBodyLengthLimit = 5_242_880)]
    [ProducesResponseType(typeof(IngestApiSpecResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> Ingest(
        [FromForm] IngestApiSpecRequest request,
        [FromQuery] bool force = false,
        CancellationToken cancellationToken = default)
    {
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (!Guid.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized(new { message = "Invalid user identity." });
        }

        SpecFileData? fileData = request.File is not null
            ? new SpecFileData(request.File.FileName, request.File.Length, request.File.OpenReadStream)
            : null;

        var command = new IngestApiSpecCommand(userId, fileData, request.Url, force);

        try
        {
            var result = await _sender.Send(command, cancellationToken);
            return Ok(result);
        }
        catch (ValidationException ex)
        {
            return BadRequest(new
            {
                message = "Validation failed.",
                errors = ex.Errors.Select(e => new { e.PropertyName, e.ErrorMessage })
            });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (HttpRequestException ex)
        {
            _logger.LogWarning(ex, "Failed to download OpenAPI specification from URL.");
            return BadRequest(new { message = $"Failed to download specification: {ex.Message}" });
        }
        catch (TaskCanceledException ex) when (!cancellationToken.IsCancellationRequested)
        {
            _logger.LogWarning(ex, "Timed out downloading OpenAPI specification from URL.");
            return BadRequest(new { message = "Timed out while downloading the OpenAPI specification." });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unexpected error during OpenAPI specification ingestion.");
            return StatusCode(StatusCodes.Status500InternalServerError,
                new { message = "An error occurred while ingesting the OpenAPI specification." });
        }
    }
}

public sealed class IngestApiSpecRequest
{
    public IFormFile? File { get; set; }
    public string? Url { get; set; }
}
