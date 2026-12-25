namespace APITestPilot.Application.Features.Specs.DTOs;

public record SpecFileData(
    string FileName,
    long Length,
    Func<Stream> OpenReadStream
);

public record EndpointSummaryDto(
    string Method,
    string Path,
    string? OperationId,
    string? Summary,
    IReadOnlyList<string> Tags,
    bool RequiresAuth
);

public record SecuritySchemeDto(
    string Key,
    string Type,
    string? Scheme,
    string? In,
    string? ParameterName
);

public record IngestApiSpecResponse(
    Guid SpecId,
    string Title,
    string? ApiVersion,
    string OpenApiSpecVersion,
    string? BaseUrl,
    int EndpointsCount,
    IReadOnlyList<EndpointSummaryDto> EndpointsSummary,
    IReadOnlyList<SecuritySchemeDto> SecuritySchemes,
    string ContentHash = "",
    bool IsDuplicate = false,
    bool HasSavedPlan = false
);
