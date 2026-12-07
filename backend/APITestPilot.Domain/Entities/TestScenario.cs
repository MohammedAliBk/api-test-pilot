using APITestPilot.Domain.Enums;

namespace APITestPilot.Domain.Entities;

public class TestScenario
{
    public Guid Id { get; set; }
    public Guid TestSuiteId { get; set; }
    public int SortOrder { get; set; }
    public string Name { get; set; } = null!;
    public string? Description { get; set; }
    public ScenarioType ScenarioType { get; set; }
    public bool IsParallelSafe { get; set; } = true;
    public string? VariablesJson { get; set; }
    public TestSuite TestSuite { get; set; } = null!;
    public ICollection<TestCase> TestCases { get; set; } = new List<TestCase>();
}
