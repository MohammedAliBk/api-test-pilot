using System.Text.Json;
using APITestPilot.Application.Contracts.Shared;
using APITestPilot.Application.Features.Planner.Commands;
using APITestPilot.Application.Features.Planner.DTOs;
using APITestPilot.Application.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace APITestPilot.Application.Features.Planner.Queries;

public record GetPlannerContractQuery(
    Guid UserId,
    Guid SpecId
) : IRequest<PlannerPlanResponse>;

public class GetPlannerContractQueryHandler : IRequestHandler<GetPlannerContractQuery, PlannerPlanResponse>
{
    private static readonly JsonSerializerOptions CamelCaseJsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    private readonly IAPITestPilotDbContext _context;

    public GetPlannerContractQueryHandler(IAPITestPilotDbContext context)
    {
        _context = context;
    }

    public async Task<PlannerPlanResponse> Handle(GetPlannerContractQuery request, CancellationToken cancellationToken)
    {
        var spec = await _context.ApiSpecifications
            .AsNoTracking()
            .Include(s => s.Project)
            .FirstOrDefaultAsync(s => s.Id == request.SpecId, cancellationToken);

        if (spec is null || (spec.UserId != request.UserId && spec.Project.OwnerUserId != request.UserId))
        {
            throw new KeyNotFoundException($"API specification '{request.SpecId}' was not found.");
        }

        var suites = await _context.TestSuites
            .AsNoTracking()
            .Include(ts => ts.Scenarios)
            .Where(ts => ts.ProjectId == spec.ProjectId && !ts.IsArchived)
            .OrderBy(ts => ts.CreatedAt)
            .ThenBy(ts => ts.Name)
            .ToListAsync(cancellationToken);

        var savedSuites = new List<SavedPlannedSuiteDto>(suites.Count);
        var totalScenarios = 0;

        foreach (var suite in suites)
        {
            var involvedEndpoints = DeserializeOrEmpty<ContractEndpointDto>(suite.InvolvedEndpointsJson);
            var orderedScenarios = suite.Scenarios
                .OrderBy(s => s.SortOrder)
                .Select(s => new SavedPlannedScenarioDto(
                    s.Id,
                    s.SortOrder,
                    s.ScenarioType.ToString(),
                    s.Name,
                    s.IsParallelSafe))
                .ToList();

            totalScenarios += orderedScenarios.Count;

            savedSuites.Add(new SavedPlannedSuiteDto(
                suite.Id,
                suite.Name,
                suite.Description,
                suite.IsParallelSafe,
                involvedEndpoints,
                orderedScenarios));
        }

        var warnings = DeserializeOrEmpty<ContractWarningDto>(spec.PlannerWarningsJson);

        return new PlannerPlanResponse(
            spec.Id,
            spec.ProjectId,
            SavePlannerContractCommandHandler.SupportedContractVersion,
            new ContractSpecificationDto(
                spec.ApiTitle ?? spec.Name,
                spec.ApiVersion ?? string.Empty),
            savedSuites.Count,
            totalScenarios,
            savedSuites,
            warnings);
    }

    private static IReadOnlyList<T> DeserializeOrEmpty<T>(string? json)
    {
        if (string.IsNullOrWhiteSpace(json))
        {
            return [];
        }

        return JsonSerializer.Deserialize<List<T>>(json, CamelCaseJsonOptions) ?? [];
    }
}
