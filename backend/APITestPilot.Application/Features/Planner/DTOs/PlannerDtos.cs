using APITestPilot.Application.Contracts.Shared;

namespace APITestPilot.Application.Features.Planner.DTOs;

public record SavedPlannedScenarioDto(
    Guid ScenarioId,
    int SortOrder,
    string Type,
    string Name,
    bool IsParallelSafe
);

public record SavedPlannedSuiteDto(
    Guid SuiteId,
    string SuiteName,
    string? Description,
    bool IsParallelSafe,
    IReadOnlyList<ContractEndpointDto> InvolvedEndpoints,
    IReadOnlyList<SavedPlannedScenarioDto> PlannedScenarios
);

public record PlannerPlanResponse(
    Guid SpecId,
    Guid ProjectId,
    string ContractVersion,
    ContractSpecificationDto Specification,
    int SuitesCount,
    int ScenariosCount,
    IReadOnlyList<SavedPlannedSuiteDto> SuitesPlan,
    IReadOnlyList<ContractWarningDto> Warnings
);
