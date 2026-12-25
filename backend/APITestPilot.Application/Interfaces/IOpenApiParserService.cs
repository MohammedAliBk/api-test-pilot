using APITestPilot.Application.Features.Specs.DTOs;

namespace APITestPilot.Application.Interfaces;

public sealed record OpenApiParseResult(
    bool IsSuccess,
    string? ErrorMessage,
    IReadOnlyList<string> Errors,
    ParsedOpenApiSpec? Spec
);

public sealed record ParsedOpenApiSpec(
    string Title,
    string? ApiVersion,
    string OpenApiSpecVersion,
    string? BaseUrl,
    string NormalizedSpecJson,
    int EndpointsCount,
    IReadOnlyList<EndpointSummaryDto> EndpointsSummary,
    IReadOnlyList<SecuritySchemeDto> SecuritySchemes
);

public interface IOpenApiParserService
{
    Task<OpenApiParseResult> ParseAsync(
        Stream specStream,
        string? fallbackTitle = null,
        CancellationToken cancellationToken = default);
}
