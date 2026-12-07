using System.Text.Json.Serialization;
using APITestPilot.Application.Contracts.Shared;

namespace APITestPilot.Application.Features.Planner.DTOs;

/// <summary>
/// Represents the planner-contract.v1.2 payload produced by the test planner.
/// </summary>
public record PlannerContractDto(
    [property: JsonPropertyName("contractVersion")] string ContractVersion,
    [property: JsonPropertyName("specification")] ContractSpecificationDto Specification,
    [property: JsonPropertyName("suitesPlan")] IReadOnlyList<PlannedSuiteDto> SuitesPlan,
    [property: JsonPropertyName("warnings")] IReadOnlyList<ContractWarningDto> Warnings
);

/// <summary>
/// Represents a planned test suite along with its involved endpoints and scenarios.
/// </summary>
public record PlannedSuiteDto(
    [property: JsonPropertyName("suiteName")] string SuiteName,
    [property: JsonPropertyName("description")] string Description,
    [property: JsonPropertyName("isParallelSafe")] bool IsParallelSafe,
    [property: JsonPropertyName("involvedEndpoints")] IReadOnlyList<ContractEndpointDto> InvolvedEndpoints,
    [property: JsonPropertyName("plannedScenarios")] IReadOnlyList<PlannedScenarioDto> PlannedScenarios
);

/// <summary>
/// Represents a planned test scenario within a suite.
/// </summary>
public record PlannedScenarioDto(
    [property: JsonPropertyName("type")] string Type,
    [property: JsonPropertyName("name")] string Name
);
