using System.Text.Json;
using APITestPilot.Application.Contracts.Shared;
using APITestPilot.Application.Features.Planner.DTOs;
using APITestPilot.Application.Interfaces;
using APITestPilot.Domain.Entities;
using APITestPilot.Domain.Enums;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace APITestPilot.Application.Features.Planner.Commands;

public record SavePlannerContractCommand(
    Guid UserId,
    Guid SpecId,
    PlannerContractDto Plan
) : IRequest<PlannerPlanResponse>;

public class SavePlannerContractCommandHandler : IRequestHandler<SavePlannerContractCommand, PlannerPlanResponse>
{
    public const string SupportedContractVersion = "1.2-plan";

    private static readonly JsonSerializerOptions CamelCaseJsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    private readonly IAPITestPilotDbContext _context;
    private readonly IValidator<SavePlannerContractCommand>? _validator;

    public SavePlannerContractCommandHandler(
        IAPITestPilotDbContext context,
        IValidator<SavePlannerContractCommand>? validator = null)
    {
        _context = context;
        _validator = validator;
    }

    public async Task<PlannerPlanResponse> Handle(SavePlannerContractCommand request, CancellationToken cancellationToken)
    {
        if (_validator is not null)
        {
            var validationResult = await _validator.ValidateAsync(request, cancellationToken);
            if (!validationResult.IsValid)
            {
                throw new ValidationException(validationResult.Errors);
            }
        }

        var spec = await _context.ApiSpecifications
            .Include(s => s.Project)
            .FirstOrDefaultAsync(s => s.Id == request.SpecId, cancellationToken);

        if (spec is null || (spec.UserId != request.UserId && spec.Project.OwnerUserId != request.UserId))
        {
            throw new KeyNotFoundException($"API specification '{request.SpecId}' was not found.");
        }

        var now = DateTime.UtcNow;
        var warnings = request.Plan.Warnings ?? [];
        spec.PlannerWarningsJson = JsonSerializer.Serialize(warnings, CamelCaseJsonOptions);

        var existingSuites = await _context.TestSuites
            .Include(ts => ts.Scenarios)
            .Where(ts => ts.ProjectId == spec.ProjectId)
            .ToListAsync(cancellationToken);

        var existingByName = existingSuites.ToDictionary(
            ts => ts.Name,
            ts => ts,
            StringComparer.OrdinalIgnoreCase);

        var savedSuites = new List<SavedPlannedSuiteDto>(request.Plan.SuitesPlan.Count);
        var totalScenarios = 0;

        foreach (var plannedSuite in request.Plan.SuitesPlan)
        {
            var suiteName = plannedSuite.SuiteName.Trim();
            var description = string.IsNullOrWhiteSpace(plannedSuite.Description)
                ? null
                : plannedSuite.Description.Trim();
            var endpoints = plannedSuite.InvolvedEndpoints ?? [];
            var endpointsJson = JsonSerializer.Serialize(
                endpoints.Select(e => new ContractEndpointDto(e.Method.Trim().ToUpperInvariant(), e.Path.Trim())).ToList(),
                CamelCaseJsonOptions);

            if (existingByName.TryGetValue(suiteName, out var suite))
            {
                suite.Description = description;
                suite.IsParallelSafe = plannedSuite.IsParallelSafe;
                suite.InvolvedEndpointsJson = endpointsJson;
                suite.IsArchived = false;
                suite.UpdatedAt = now;

                if (suite.Scenarios.Count > 0)
                {
                    _context.TestScenarios.RemoveRange(suite.Scenarios);
                    suite.Scenarios.Clear();
                }
            }
            else
            {
                suite = new TestSuite
                {
                    Id = Guid.NewGuid(),
                    ProjectId = spec.ProjectId,
                    Name = suiteName,
                    Description = description,
                    IsParallelSafe = plannedSuite.IsParallelSafe,
                    InvolvedEndpointsJson = endpointsJson,
                    CreatedByUserId = request.UserId,
                    CreatedAt = now,
                    IsArchived = false
                };

                _context.TestSuites.Add(suite);
                existingByName[suiteName] = suite;
            }

            var savedScenarios = new List<SavedPlannedScenarioDto>(plannedSuite.PlannedScenarios.Count);

            for (var i = 0; i < plannedSuite.PlannedScenarios.Count; i++)
            {
                var plannedScenario = plannedSuite.PlannedScenarios[i];
                var scenarioType = Enum.Parse<ScenarioType>(plannedScenario.Type.Trim(), ignoreCase: true);

                var scenario = new TestScenario
                {
                    Id = Guid.NewGuid(),
                    TestSuiteId = suite.Id,
                    SortOrder = i + 1,
                    Name = plannedScenario.Name.Trim(),
                    ScenarioType = scenarioType,
                    IsParallelSafe = plannedSuite.IsParallelSafe
                };

                _context.TestScenarios.Add(scenario);
                savedScenarios.Add(new SavedPlannedScenarioDto(
                    scenario.Id,
                    scenario.SortOrder,
                    scenario.ScenarioType.ToString(),
                    scenario.Name,
                    scenario.IsParallelSafe));
            }

            totalScenarios += savedScenarios.Count;

            savedSuites.Add(new SavedPlannedSuiteDto(
                suite.Id,
                suite.Name,
                suite.Description,
                suite.IsParallelSafe,
                endpoints.Select(e => new ContractEndpointDto(e.Method.Trim().ToUpperInvariant(), e.Path.Trim())).ToList(),
                savedScenarios));
        }

        await _context.SaveChangesAsync(cancellationToken);

        return new PlannerPlanResponse(
            spec.Id,
            spec.ProjectId,
            SupportedContractVersion,
            new ContractSpecificationDto(
                request.Plan.Specification.ApiTitle.Trim(),
                request.Plan.Specification.ApiVersion.Trim()),
            savedSuites.Count,
            totalScenarios,
            savedSuites,
            warnings);
    }
}
