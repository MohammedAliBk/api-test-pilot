using System.Text.Json;
using System.Text.Json.Serialization;
using APITestPilot.Application.Contracts.Shared;

namespace APITestPilot.Application.Features.TestGeneration.DTOs;

/// <summary>
/// Represents the ai-contract.v1.2 payload produced by the AI test generator.
/// </summary>
public record AiContractDto(
    [property: JsonPropertyName("contractVersion")] string ContractVersion,
    [property: JsonPropertyName("specification")] ContractSpecificationDto Specification,
    [property: JsonPropertyName("summary")] AiContractSummaryDto Summary,
    [property: JsonPropertyName("requiredEnvironmentVariables")] IReadOnlyList<AiRequiredEnvironmentVariableDto> RequiredEnvironmentVariables,
    [property: JsonPropertyName("suites")] IReadOnlyList<AiGeneratedSuiteDto> Suites,
    [property: JsonPropertyName("warnings")] IReadOnlyList<ContractWarningDto> Warnings
);

/// <summary>
/// Aggregate counts for suites, scenarios, and test cases in an AI contract.
/// </summary>
public record AiContractSummaryDto(
    [property: JsonPropertyName("suiteCount")] int SuiteCount,
    [property: JsonPropertyName("scenarioCount")] int ScenarioCount,
    [property: JsonPropertyName("caseCount")] int CaseCount
);

/// <summary>
/// Describes an environment variable required to execute the generated test suites.
/// </summary>
public record AiRequiredEnvironmentVariableDto(
    [property: JsonPropertyName("name")] string Name,
    [property: JsonPropertyName("description")] string Description,
    [property: JsonPropertyName("isSecret")] bool IsSecret
);

/// <summary>
/// Represents a generated test suite containing ordered scenarios.
/// </summary>
public record AiGeneratedSuiteDto(
    [property: JsonPropertyName("name")] string Name,
    [property: JsonPropertyName("description")] string Description,
    [property: JsonPropertyName("isParallelSafe")] bool IsParallelSafe,
    [property: JsonPropertyName("involvedEndpoints")] IReadOnlyList<ContractEndpointDto> InvolvedEndpoints,
    [property: JsonPropertyName("scenarios")] IReadOnlyList<AiGeneratedScenarioDto> Scenarios
);

/// <summary>
/// Represents an ordered test scenario within a generated suite.
/// </summary>
public record AiGeneratedScenarioDto(
    [property: JsonPropertyName("order")] int Order,
    [property: JsonPropertyName("name")] string Name,
    [property: JsonPropertyName("type")] string Type,
    [property: JsonPropertyName("description")] string Description,
    [property: JsonPropertyName("isParallelSafe")] bool IsParallelSafe,
    [property: JsonPropertyName("variables")] IReadOnlyDictionary<string, string> Variables,
    [property: JsonPropertyName("cases")] IReadOnlyList<AiGeneratedCaseDto> Cases
);

/// <summary>
/// Retry configuration for a generated test case.
/// </summary>
public record AiCaseRetryDto(
    [property: JsonPropertyName("maxAttempts")] int MaxAttempts,
    [property: JsonPropertyName("intervalMs")] int IntervalMs
);

/// <summary>
/// Concurrency configuration for a generated test case.
/// </summary>
public record AiCaseConcurrencyDto(
    [property: JsonPropertyName("requestsCount")] int RequestsCount,
    [property: JsonPropertyName("expectedSuccessCount")] int ExpectedSuccessCount,
    [property: JsonPropertyName("expectedRejectedStatusCodes")] IReadOnlyList<int> ExpectedRejectedStatusCodes
);

/// <summary>
/// Represents a single executable test case within a scenario.
/// </summary>
public record AiGeneratedCaseDto(
    [property: JsonPropertyName("order")] int Order,
    [property: JsonPropertyName("name")] string Name,
    [property: JsonPropertyName("priority")] int Priority,
    [property: JsonPropertyName("onFailure")] string OnFailure,
    [property: JsonPropertyName("isCleanup")] bool IsCleanup,
    [property: JsonPropertyName("delayBeforeMs")] int? DelayBeforeMs,
    [property: JsonPropertyName("retry")] AiCaseRetryDto? Retry,
    [property: JsonPropertyName("concurrency")] AiCaseConcurrencyDto? Concurrency,
    [property: JsonPropertyName("request")] AiCaseRequestDto Request,
    [property: JsonPropertyName("extract")] IReadOnlyList<AiCaseExtractionDto> Extract,
    [property: JsonPropertyName("assertions")] IReadOnlyList<AiCaseAssertionDto> Assertions
);

/// <summary>
/// HTTP request definition for a generated test case.
/// </summary>
public record AiCaseRequestDto(
    [property: JsonPropertyName("endpoint")] ContractEndpointDto Endpoint,
    [property: JsonPropertyName("pathParameters")] IReadOnlyDictionary<string, string> PathParameters,
    [property: JsonPropertyName("queryParameters")] IReadOnlyDictionary<string, string> QueryParameters,
    [property: JsonPropertyName("headers")] IReadOnlyDictionary<string, string> Headers,
    [property: JsonPropertyName("body")] JsonElement? Body,
    [property: JsonPropertyName("contentType")] string? ContentType,
    [property: JsonPropertyName("timeoutMs")] int? TimeoutMs
);

/// <summary>
/// Variable extraction rule applied to a test case response.
/// </summary>
public record AiCaseExtractionDto(
    [property: JsonPropertyName("variable")] string Variable,
    [property: JsonPropertyName("source")] string Source,
    [property: JsonPropertyName("path")] string Path,
    [property: JsonPropertyName("fallbackPaths")] IReadOnlyList<string> FallbackPaths,
    [property: JsonPropertyName("required")] bool Required
);

/// <summary>
/// Assertion rule evaluated against a test case response.
/// </summary>
public record AiCaseAssertionDto(
    [property: JsonPropertyName("type")] string Type,
    [property: JsonPropertyName("target")] string? Target,
    [property: JsonPropertyName("operator")] string Operator,
    [property: JsonPropertyName("expected")] JsonElement? Expected,
    [property: JsonPropertyName("errorMessage")] string? ErrorMessage
);
