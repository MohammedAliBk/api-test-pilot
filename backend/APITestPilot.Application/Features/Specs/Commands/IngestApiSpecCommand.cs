using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using APITestPilot.Application.Features.Specs.DTOs;
using APITestPilot.Application.Interfaces;
using APITestPilot.Domain.Entities;
using FluentValidation;
using FluentValidation.Results;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace APITestPilot.Application.Features.Specs.Commands;

public record IngestApiSpecCommand(
    Guid UserId,
    SpecFileData? File,
    string? Url,
    bool Force = false
) : IRequest<IngestApiSpecResponse>;

public class IngestApiSpecCommandHandler : IRequestHandler<IngestApiSpecCommand, IngestApiSpecResponse>
{
    private static readonly JsonSerializerOptions CamelCaseJsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    private readonly ISpecDownloader _specDownloader;
    private readonly IOpenApiParserService _openApiParserService;
    private readonly IAPITestPilotDbContext _context;
    private readonly IValidator<IngestApiSpecCommand>? _validator;

    public IngestApiSpecCommandHandler(
        ISpecDownloader specDownloader,
        IOpenApiParserService openApiParserService,
        IAPITestPilotDbContext context,
        IValidator<IngestApiSpecCommand>? validator = null)
    {
        _specDownloader = specDownloader;
        _openApiParserService = openApiParserService;
        _context = context;
        _validator = validator;
    }

    public async Task<IngestApiSpecResponse> Handle(IngestApiSpecCommand request, CancellationToken cancellationToken)
    {
        if (_validator != null)
        {
            var validationResult = await _validator.ValidateAsync(request, cancellationToken);
            if (!validationResult.IsValid)
            {
                throw new ValidationException(validationResult.Errors);
            }
        }

        await using var specStream = request.File is not null
            ? request.File.OpenReadStream()
            : await _specDownloader.DownloadAsync(request.Url!, cancellationToken);

        var fallbackTitle = request.File is not null
            ? Path.GetFileNameWithoutExtension(request.File.FileName)
            : null;

        var parseResult = await _openApiParserService.ParseAsync(specStream, fallbackTitle, cancellationToken);
        if (!parseResult.IsSuccess || parseResult.Spec is null)
        {
            var failures = parseResult.Errors.Count > 0
                ? parseResult.Errors.Select(err => new ValidationFailure("OpenApiSpec", err)).ToList()
                : [new ValidationFailure("OpenApiSpec", parseResult.ErrorMessage ?? "Invalid OpenAPI specification.")];

            throw new ValidationException(failures);
        }

        var parsed = parseResult.Spec;
        var baseUrl = parsed.BaseUrl;
        if (string.IsNullOrWhiteSpace(baseUrl) && !string.IsNullOrWhiteSpace(request.Url))
        {
            var sourceUri = new Uri(request.Url.Trim(), UriKind.Absolute);
            baseUrl = sourceUri.GetLeftPart(UriPartial.Authority);
        }

        var now = DateTime.UtcNow;
        var contentHash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(parsed.NormalizedSpecJson)));

        if (!request.Force)
        {
            var existingSpec = await _context.ApiSpecifications
                .AsNoTracking()
                .Include(s => s.Project)
                .Where(s => s.IsActive &&
                            s.ContentHash == contentHash &&
                            (s.UserId == request.UserId || s.Project.OwnerUserId == request.UserId))
                .OrderByDescending(s => s.ImportedAt)
                .FirstOrDefaultAsync(cancellationToken);

            if (existingSpec is not null)
            {
                var hasSavedPlan = !string.IsNullOrWhiteSpace(existingSpec.PlannerWarningsJson) ||
                                   await _context.TestSuites
                                       .AsNoTracking()
                                       .AnyAsync(ts => ts.ProjectId == existingSpec.ProjectId && !ts.IsArchived, cancellationToken);

                var endpointsSummary = DeserializeOrEmpty<EndpointSummaryDto>(existingSpec.EndpointsSummaryJson);
                var securitySchemes = DeserializeOrEmpty<SecuritySchemeDto>(existingSpec.SecuritySchemesJson);

                return new IngestApiSpecResponse(
                    SpecId: existingSpec.Id,
                    Title: existingSpec.ApiTitle ?? existingSpec.Name,
                    ApiVersion: existingSpec.ApiVersion,
                    OpenApiSpecVersion: existingSpec.OpenApiVersion ?? parsed.OpenApiSpecVersion,
                    BaseUrl: existingSpec.BaseUrl,
                    EndpointsCount: existingSpec.EndpointsCount,
                    EndpointsSummary: endpointsSummary,
                    SecuritySchemes: securitySchemes,
                    ContentHash: existingSpec.ContentHash,
                    IsDuplicate: true,
                    HasSavedPlan: hasSavedPlan
                );
            }
        }

        var project = new Project
        {
            Id = Guid.NewGuid(),
            OwnerUserId = request.UserId,
            Name = Truncate(parsed.Title, 120),
            CreatedAt = now,
            IsArchived = false
        };

        var specification = new ApiSpecification
        {
            Id = Guid.NewGuid(),
            ProjectId = project.Id,
            UserId = request.UserId,
            Name = Truncate(parsed.Title, 160),
            SourceType = request.File is not null ? "FileUpload" : "Url",
            SourceFileName = request.File is not null ? Truncate(request.File.FileName, 260) : null,
            SourceUrl = request.Url is not null ? Truncate(request.Url.Trim(), 2048) : null,
            VersionNumber = 1,
            Format = "OpenAPI",
            OpenApiVersion = Truncate(parsed.OpenApiSpecVersion, 20),
            ApiTitle = Truncate(parsed.Title, 200),
            ApiVersion = parsed.ApiVersion is not null ? Truncate(parsed.ApiVersion, 80) : null,
            BaseUrl = baseUrl is not null ? Truncate(baseUrl, 2048) : null,
            SpecificationJson = parsed.NormalizedSpecJson,
            EndpointsCount = parsed.EndpointsCount,
            EndpointsSummaryJson = JsonSerializer.Serialize(parsed.EndpointsSummary, CamelCaseJsonOptions),
            SecuritySchemesJson = JsonSerializer.Serialize(parsed.SecuritySchemes, CamelCaseJsonOptions),
            ContentHash = contentHash,
            ImportedAt = now,
            IsActive = true
        };

        _context.Projects.Add(project);
        _context.ApiSpecifications.Add(specification);
        await _context.SaveChangesAsync(cancellationToken);

        return new IngestApiSpecResponse(
            SpecId: specification.Id,
            Title: parsed.Title,
            ApiVersion: parsed.ApiVersion,
            OpenApiSpecVersion: parsed.OpenApiSpecVersion,
            BaseUrl: specification.BaseUrl,
            EndpointsCount: parsed.EndpointsCount,
            EndpointsSummary: parsed.EndpointsSummary,
            SecuritySchemes: parsed.SecuritySchemes,
            ContentHash: contentHash,
            IsDuplicate: false,
            HasSavedPlan: false
        );
    }

    private static IReadOnlyList<T> DeserializeOrEmpty<T>(string? json)
    {
        if (string.IsNullOrWhiteSpace(json))
            return [];

        return JsonSerializer.Deserialize<List<T>>(json, CamelCaseJsonOptions) ?? [];
    }

    private static string Truncate(string value, int maxLength) =>
        value.Length <= maxLength ? value : value[..maxLength];
}
