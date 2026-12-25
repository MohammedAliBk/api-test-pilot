namespace APITestPilot.Domain.Entities;

public class TestSuite
{
    public Guid Id { get; set; }
    public Guid ProjectId { get; set; }
    public string Name { get; set; } = null!;
    public string? Description { get; set; }
    public bool IsParallelSafe { get; set; } = true;
    public string? InvolvedEndpointsJson { get; set; }
    public Guid CreatedByUserId { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public bool IsArchived { get; set; }
    public Project Project { get; set; } = null!;
    public User CreatedByUser { get; set; } = null!;
    public ICollection<TestScenario> Scenarios { get; set; } = new List<TestScenario>();
    public ICollection<TestRun> TestRuns { get; set; } = new List<TestRun>();
}
