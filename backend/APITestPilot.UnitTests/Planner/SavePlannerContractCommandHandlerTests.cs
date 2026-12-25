using APITestPilot.Application.Contracts.Shared;
using APITestPilot.Application.Features.Planner.Commands;
using APITestPilot.Application.Features.Planner.DTOs;
using APITestPilot.Application.Features.Planner.Queries;
using APITestPilot.Application.Validators;
using APITestPilot.Domain.Entities;
using APITestPilot.UnitTests.Helpers;
using Microsoft.EntityFrameworkCore;

namespace APITestPilot.UnitTests.Planner;

public class SavePlannerContractCommandHandlerTests
{
    private static (User user, Project project, ApiSpecification spec) SeedSpec(
        APITestPilot.Infrastructure.Persistence.APITestPilotDbContext db)
    {
        var user = new User
        {
            Id = Guid.NewGuid(),
            Email = "owner@example.com",
            DisplayName = "Owner",
            AuthProvider = "Local",
            CreatedAt = DateTime.UtcNow
        };
        var project = new Project
        {
            Id = Guid.NewGuid(),
            OwnerUserId = user.Id,
            Name = "Shop API",
            CreatedAt = DateTime.UtcNow
        };
        var spec = new ApiSpecification
        {
            Id = Guid.NewGuid(),
            ProjectId = project.Id,
            UserId = user.Id,
            Name = "Shop API",
            ApiTitle = "Shop API",
            ApiVersion = "v1",
            VersionNumber = 1,
            Format = "OpenAPI",
            SpecificationJson = "{}",
            ContentHash = new string('A', 64),
            ImportedAt = DateTime.UtcNow,
            IsActive = true
        };

        db.Users.Add(user);
        db.Projects.Add(project);
        db.ApiSpecifications.Add(spec);
        db.SaveChanges();

        return (user, project, spec);
    }

    private static PlannerContractDto CreateSamplePlan() => new(
        "1.2-plan",
        new ContractSpecificationDto("Shop API", "v1"),
        [
            new PlannedSuiteDto(
                "User Registration, Login & Profile",
                "Covers full user lifecycle.",
                true,
                [
                    new ContractEndpointDto("post", "/users"),
                    new ContractEndpointDto("POST", "/login"),
                    new ContractEndpointDto("GET", "/users/{id}")
                ],
                [
                    new PlannedScenarioDto("HappyPath", "Standard flow"),
                    new PlannedScenarioDto("Security", "Unauthorized and IDOR flow")
                ]),
            new PlannedSuiteDto(
                "Order Checkout & Coupon Redemption",
                "Covers checkout and race conditions.",
                true,
                [new ContractEndpointDto("POST", "/coupons/redeem")],
                [new PlannedScenarioDto("Concurrency", "Simultaneous coupon redemption")])
        ],
        [
            new ContractWarningDto(
                "EndpointNotCovered",
                "Multipart file upload is not supported.",
                new ContractEndpointDto("POST", "/users/{id}/avatar"))
        ]);

    [Fact]
    public async Task SaveAndGetPlan_PersistsSuitesScenariosEndpointsAndWarnings()
    {
        using var db = TestDbContextFactory.CreateInMemory();
        var (user, project, spec) = SeedSpec(db);
        var plan = CreateSamplePlan();

        var saveHandler = new SavePlannerContractCommandHandler(db, new SavePlannerContractValidator());
        var saveResult = await saveHandler.Handle(
            new SavePlannerContractCommand(user.Id, spec.Id, plan),
            CancellationToken.None);

        Assert.Equal(spec.Id, saveResult.SpecId);
        Assert.Equal(project.Id, saveResult.ProjectId);
        Assert.Equal("1.2-plan", saveResult.ContractVersion);
        Assert.Equal(2, saveResult.SuitesCount);
        Assert.Equal(3, saveResult.ScenariosCount);
        Assert.Single(saveResult.Warnings);
        Assert.Equal("POST", saveResult.SuitesPlan[0].InvolvedEndpoints[0].Method);

        Assert.Equal(2, await db.TestSuites.CountAsync());
        Assert.Equal(3, await db.TestScenarios.CountAsync());

        var getHandler = new GetPlannerContractQueryHandler(db);
        var getResult = await getHandler.Handle(
            new GetPlannerContractQuery(user.Id, spec.Id),
            CancellationToken.None);

        Assert.Equal(2, getResult.SuitesCount);
        Assert.Equal(3, getResult.ScenariosCount);
        Assert.Single(getResult.Warnings);
        Assert.Equal("EndpointNotCovered", getResult.Warnings[0].Code);
        Assert.Equal(3, getResult.SuitesPlan.First(s => s.SuiteName.StartsWith("User")).InvolvedEndpoints.Count);
    }

    [Fact]
    public async Task SavePlan_ReSavingSameSuiteName_UpdatesSuiteAndReplacesScenarios()
    {
        using var db = TestDbContextFactory.CreateInMemory();
        var (user, _, spec) = SeedSpec(db);
        var saveHandler = new SavePlannerContractCommandHandler(db, new SavePlannerContractValidator());

        await saveHandler.Handle(new SavePlannerContractCommand(user.Id, spec.Id, CreateSamplePlan()), CancellationToken.None);

        var updatedPlan = new PlannerContractDto(
            "1.2-plan",
            new ContractSpecificationDto("Shop API", "v1"),
            [
                new PlannedSuiteDto(
                    "User Registration, Login & Profile",
                    "Updated description.",
                    false,
                    [new ContractEndpointDto("POST", "/users")],
                    [new PlannedScenarioDto("Validation", "Updated validation scenario")])
            ],
            []);

        var result = await saveHandler.Handle(
            new SavePlannerContractCommand(user.Id, spec.Id, updatedPlan),
            CancellationToken.None);

        Assert.Equal(1, result.SuitesCount);
        Assert.Equal(1, result.ScenariosCount);

        var suite = await db.TestSuites.Include(ts => ts.Scenarios)
            .FirstAsync(ts => ts.Name == "User Registration, Login & Profile");
        Assert.Equal("Updated description.", suite.Description);
        Assert.False(suite.IsParallelSafe);
        Assert.Single(suite.Scenarios);
        Assert.Equal("Updated validation scenario", suite.Scenarios.First().Name);
    }

    [Fact]
    public async Task SavePlan_DifferentUser_ThrowsKeyNotFoundException()
    {
        using var db = TestDbContextFactory.CreateInMemory();
        var (_, _, spec) = SeedSpec(db);
        var saveHandler = new SavePlannerContractCommandHandler(db, new SavePlannerContractValidator());

        await Assert.ThrowsAsync<KeyNotFoundException>(() =>
            saveHandler.Handle(
                new SavePlannerContractCommand(Guid.NewGuid(), spec.Id, CreateSamplePlan()),
                CancellationToken.None));
    }

    [Fact]
    public async Task GetPlan_DifferentUser_ThrowsKeyNotFoundException()
    {
        using var db = TestDbContextFactory.CreateInMemory();
        var (_, _, spec) = SeedSpec(db);
        var getHandler = new GetPlannerContractQueryHandler(db);

        await Assert.ThrowsAsync<KeyNotFoundException>(() =>
            getHandler.Handle(
                new GetPlannerContractQuery(Guid.NewGuid(), spec.Id),
                CancellationToken.None));
    }
}
