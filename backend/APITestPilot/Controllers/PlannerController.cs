using System.Security.Claims;
using APITestPilot.Application.Features.Planner.Commands;
using APITestPilot.Application.Features.Planner.DTOs;
using APITestPilot.Application.Features.Planner.Queries;
using APITestPilot.RateLimiting;
using FluentValidation;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace APITestPilot.Controllers;

[ApiController]
[Route("api/specs/{specId:guid}/plan")]
[Produces("application/json")]
[Authorize]
public class PlannerController : ControllerBase
{
    private readonly ISender _sender;
    private readonly ILogger<PlannerController> _logger;

    public PlannerController(ISender sender, ILogger<PlannerController> logger)
    {
        _sender = sender;
        _logger = logger;
    }

    /// <summary>
    /// Saves the AI-generated planner-contract.v1.2 test plan for an ingested API specification.
    /// </summary>
    /// <param name="specId">Identifier of the ingested API specification.</param>
    /// <param name="plan">The planner-contract.v1.2 payload returned by the AI planner.</param>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>The persisted test suites, scenarios, involved endpoints, and warnings.</returns>
    /// <response code="200">Planner contract validated and saved.</response>
    /// <response code="400">Contract validation failed.</response>
    /// <response code="401">Unauthorized — missing or invalid JWT token.</response>
    /// <response code="404">API specification not found or not owned by the user.</response>
    /// <response code="500">Unexpected server error while saving the plan.</response>
    [EnableRateLimiting(ApiRateLimitingPolicies.ApiGeneral)]
    [HttpPost]
    [Consumes("application/json")]
    [ProducesResponseType(typeof(PlannerPlanResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> SavePlan(
        [FromRoute] Guid specId,
        [FromBody] PlannerContractDto plan,
        CancellationToken cancellationToken)
    {
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (!Guid.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized(new { message = "Invalid user identity." });
        }

        try
        {
            var result = await _sender.Send(new SavePlannerContractCommand(userId, specId, plan), cancellationToken);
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
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unexpected error while saving planner contract for spec {SpecId}.", specId);
            return StatusCode(StatusCodes.Status500InternalServerError,
                new { message = "An error occurred while saving the planner contract." });
        }
    }

    /// <summary>
    /// Retrieves the saved planner-contract.v1.2 test plan (suites, scenarios, involved endpoints, and warnings) for an API specification.
    /// </summary>
    /// <param name="specId">Identifier of the ingested API specification.</param>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>The persisted test plan for the specification.</returns>
    /// <response code="200">Saved planner contract returned.</response>
    /// <response code="401">Unauthorized — missing or invalid JWT token.</response>
    /// <response code="404">API specification not found or not owned by the user.</response>
    /// <response code="500">Unexpected server error while retrieving the plan.</response>
    [EnableRateLimiting(ApiRateLimitingPolicies.ApiGeneral)]
    [HttpGet]
    [ProducesResponseType(typeof(PlannerPlanResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> GetPlan(
        [FromRoute] Guid specId,
        CancellationToken cancellationToken)
    {
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (!Guid.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized(new { message = "Invalid user identity." });
        }

        try
        {
            var result = await _sender.Send(new GetPlannerContractQuery(userId, specId), cancellationToken);
            return Ok(result);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unexpected error while retrieving planner contract for spec {SpecId}.", specId);
            return StatusCode(StatusCodes.Status500InternalServerError,
                new { message = "An error occurred while retrieving the planner contract." });
        }
    }
}
