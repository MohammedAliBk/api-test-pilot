using System.Text.Json.Serialization;

namespace APITestPilot.Application.Contracts.Shared;

/// <summary>
/// Metadata identifying the target API specification in a contract payload.
/// </summary>
public record ContractSpecificationDto(
    [property: JsonPropertyName("apiTitle")] string ApiTitle,
    [property: JsonPropertyName("apiVersion")] string ApiVersion
);

/// <summary>
/// Identifies an API endpoint by HTTP method and path template.
/// </summary>
public record ContractEndpointDto(
    [property: JsonPropertyName("method")] string Method,
    [property: JsonPropertyName("path")] string Path
);

/// <summary>
/// Represents a warning emitted when an endpoint or feature cannot be fully covered.
/// </summary>
public record ContractWarningDto(
    [property: JsonPropertyName("code")] string Code,
    [property: JsonPropertyName("message")] string Message,
    [property: JsonPropertyName("endpoint")] ContractEndpointDto? Endpoint
);
