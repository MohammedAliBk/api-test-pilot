using APITestPilot.Application.Features.Specs.DTOs;
using APITestPilot.Application.Interfaces;
using Microsoft.OpenApi;
using Microsoft.OpenApi.Reader;

namespace APITestPilot.Infrastructure.Services;

public sealed class OpenApiParserService : IOpenApiParserService
{
    public async Task<OpenApiParseResult> ParseAsync(
        Stream specStream,
        string? fallbackTitle = null,
        CancellationToken cancellationToken = default)
    {
        var settings = new OpenApiReaderSettings();
        settings.AddYamlReader();

        ReadResult result;
        try
        {
            result = await OpenApiDocument.LoadAsync(specStream, format: null, settings, cancellationToken);
        }
        catch (Exception ex)
        {
            return new OpenApiParseResult(
                IsSuccess: false,
                ErrorMessage: "Failed to parse OpenAPI specification.",
                Errors: [ex.Message],
                Spec: null);
        }

        var errors = result.Diagnostic?.Errors?
            .Select(e => string.IsNullOrWhiteSpace(e.Pointer) ? e.Message : $"{e.Pointer}: {e.Message}")
            .ToList() ?? [];

        if (errors.Count > 0)
        {
            return new OpenApiParseResult(
                IsSuccess: false,
                ErrorMessage: "OpenAPI specification validation failed.",
                Errors: errors,
                Spec: null);
        }

        var document = result.Document;
        if (document is null || document.Paths is null || document.Paths.Count == 0)
        {
            return new OpenApiParseResult(
                IsSuccess: false,
                ErrorMessage: "OpenAPI specification must define at least one path.",
                Errors: ["The specification contains no paths."],
                Spec: null);
        }

        var detectedVersion = result.Diagnostic?.SpecificationVersion ?? OpenApiSpecVersion.OpenApi3_0;
        var serializeVersion = detectedVersion == OpenApiSpecVersion.OpenApi2_0
            ? OpenApiSpecVersion.OpenApi3_0
            : detectedVersion;

        var normalizedSpecJson = await document.SerializeAsJsonAsync(serializeVersion, cancellationToken);

        var title = !string.IsNullOrWhiteSpace(document.Info?.Title)
            ? document.Info.Title.Trim()
            : (!string.IsNullOrWhiteSpace(fallbackTitle) ? fallbackTitle.Trim() : "Untitled API");

        var apiVersion = string.IsNullOrWhiteSpace(document.Info?.Version)
            ? null
            : document.Info.Version.Trim();

        var baseUrl = document.Servers?.FirstOrDefault()?.Url;
        if (string.IsNullOrWhiteSpace(baseUrl))
            baseUrl = null;

        var globalRequiresAuth = document.Security?.Any(req => req.Count > 0) == true;

        var endpointsSummary = new List<EndpointSummaryDto>();
        foreach (var (pathKey, pathItem) in document.Paths)
        {
            if (pathItem?.Operations is null)
                continue;

            foreach (var (httpMethod, operation) in pathItem.Operations)
            {
                if (operation is null)
                    continue;

                var requiresAuth = operation.Security is { Count: > 0 }
                    ? operation.Security.Any(req => req.Count > 0)
                    : globalRequiresAuth;

                var tags = operation.Tags?
                    .Select(t => t.Name)
                    .Where(n => !string.IsNullOrWhiteSpace(n))
                    .Select(n => n!)
                    .ToList() ?? [];

                endpointsSummary.Add(new EndpointSummaryDto(
                    Method: httpMethod.Method.ToUpperInvariant(),
                    Path: pathKey,
                    OperationId: string.IsNullOrWhiteSpace(operation.OperationId) ? null : operation.OperationId,
                    Summary: string.IsNullOrWhiteSpace(operation.Summary) ? null : operation.Summary,
                    Tags: tags,
                    RequiresAuth: requiresAuth));
            }
        }

        var securitySchemes = new List<SecuritySchemeDto>();
        if (document.Components?.SecuritySchemes is not null)
        {
            foreach (var (key, scheme) in document.Components.SecuritySchemes)
            {
                if (scheme is null)
                    continue;

                securitySchemes.Add(new SecuritySchemeDto(
                    Key: key,
                    Type: scheme.Type?.ToString() ?? string.Empty,
                    Scheme: string.IsNullOrWhiteSpace(scheme.Scheme) ? null : scheme.Scheme,
                    In: scheme.In?.ToString().ToLowerInvariant(),
                    ParameterName: string.IsNullOrWhiteSpace(scheme.Name) ? null : scheme.Name));
            }
        }

        var parsed = new ParsedOpenApiSpec(
            Title: title,
            ApiVersion: apiVersion,
            OpenApiSpecVersion: detectedVersion.ToString(),
            BaseUrl: baseUrl,
            NormalizedSpecJson: normalizedSpecJson,
            EndpointsCount: endpointsSummary.Count,
            EndpointsSummary: endpointsSummary,
            SecuritySchemes: securitySchemes);

        return new OpenApiParseResult(
            IsSuccess: true,
            ErrorMessage: null,
            Errors: Array.Empty<string>(),
            Spec: parsed);
    }
}
