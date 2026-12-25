using APITestPilot.Application.Contracts.Shared;
using APITestPilot.Application.Features.Planner.Commands;
using APITestPilot.Application.Features.Planner.DTOs;
using APITestPilot.Application.Validators;

namespace APITestPilot.UnitTests.Planner;

public class SavePlannerContractValidatorTests
{
    private readonly SavePlannerContractValidator _validator = new();

    private static PlannerContractDto CreateValidPlan() => new(
        "1.2-plan",
        new ContractSpecificationDto("Shop API", "v1"),
        [
            new PlannedSuiteDto(
                "Users",
                "User lifecycle",
                true,
                [new ContractEndpointDto("POST", "/users")],
                [new PlannedScenarioDto("HappyPath", "Create user")])
        ],
        []);

    [Fact]
    public void Validate_ValidContract_Passes()
    {
        var cmd = new SavePlannerContractCommand(Guid.NewGuid(), Guid.NewGuid(), CreateValidPlan());
        var result = _validator.Validate(cmd);
        Assert.True(result.IsValid);
    }

    [Fact]
    public void Validate_UnsupportedContractVersion_Fails()
    {
        var plan = CreateValidPlan() with { ContractVersion = "1.0-plan" };
        var result = _validator.Validate(new SavePlannerContractCommand(Guid.NewGuid(), Guid.NewGuid(), plan));
        Assert.False(result.IsValid);
    }

    [Fact]
    public void Validate_DuplicateSuiteNames_Fails()
    {
        var suite = CreateValidPlan().SuitesPlan[0];
        var plan = CreateValidPlan() with
        {
            SuitesPlan = [suite, suite with { SuiteName = "users" }]
        };
        var result = _validator.Validate(new SavePlannerContractCommand(Guid.NewGuid(), Guid.NewGuid(), plan));
        Assert.False(result.IsValid);
    }

    [Fact]
    public void Validate_InvalidScenarioType_Fails()
    {
        var plan = CreateValidPlan() with
        {
            SuitesPlan =
            [
                CreateValidPlan().SuitesPlan[0] with
                {
                    PlannedScenarios = [new PlannedScenarioDto("UnknownType", "Bad scenario")]
                }
            ]
        };
        var result = _validator.Validate(new SavePlannerContractCommand(Guid.NewGuid(), Guid.NewGuid(), plan));
        Assert.False(result.IsValid);
    }

    [Fact]
    public void Validate_InvalidHttpMethod_Fails()
    {
        var plan = CreateValidPlan() with
        {
            SuitesPlan =
            [
                CreateValidPlan().SuitesPlan[0] with
                {
                    InvolvedEndpoints = [new ContractEndpointDto("FETCH", "/users")]
                }
            ]
        };
        var result = _validator.Validate(new SavePlannerContractCommand(Guid.NewGuid(), Guid.NewGuid(), plan));
        Assert.False(result.IsValid);
    }
}
