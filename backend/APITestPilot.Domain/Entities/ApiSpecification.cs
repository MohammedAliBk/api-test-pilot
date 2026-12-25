namespace APITestPilot.Domain.Entities;

public class ApiSpecification
{
    public Guid Id { get; set; }
    public Guid ProjectId { get; set; }
    public Guid? UserId { get; set; }
    public string Name { get; set; } = null!;
    public string? SourceType { get; set; }
    public string? SourceFileName { get; set; }
    public string? SourceUrl { get; set; }
    public int VersionNumber { get; set; }
    public string Format { get; set; } = "OpenAPI";
    public string? OpenApiVersion { get; set; }
    public string? ApiTitle { get; set; }
    public string? ApiVersion { get; set; }
    public string? BaseUrl { get; set; }
    public string SpecificationJson { get; set; } = null!;
    public int EndpointsCount { get; set; }
    public string? EndpointsSummaryJson { get; set; }
    public string? SecuritySchemesJson { get; set; }
    public string? PlannerWarningsJson { get; set; }
    public string ContentHash { get; set; } = null!;
    public DateTime ImportedAt { get; set; }
    public bool IsActive { get; set; } = true;
    public Project Project { get; set; } = null!;
    public User? User { get; set; }
    public ICollection<Endpoint> Endpoints { get; set; } = new List<Endpoint>();
    public ICollection<TestRun> TestRuns { get; set; } = new List<TestRun>();
}
