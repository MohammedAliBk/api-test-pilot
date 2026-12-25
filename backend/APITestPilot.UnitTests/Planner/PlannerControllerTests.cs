using System.Security.Claims;
using APITestPilot.Application.Contracts.Shared;
using APITestPilot.Application.Features.Planner.Commands;
using APITestPilot.Application.Features.Planner.DTOs;
using APITestPilot.Application.Features.Planner.Queries;
using APITestPilot.Controllers;
using FluentValidation;
using FluentValidation.Results;
using MediatR;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using Moq;

namespace APITestPilot.UnitTests.Planner;

public class PlannerControllerTests
{
    private static PlannerController CreateController(ISender sender, Guid? userId = null)
    {
        var controller = new PlannerController(sender, Mock.Of<ILogger<PlannerController>>());
        var identity = userId.HasValue
            ? new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, userId.Value.ToString())], "TestAuth")
            : new ClaimsIdentity();

        controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext { User = new ClaimsPrincipal(identity) }
        };
        return controller;
    }

    private static PlannerContractDto CreateSamplePlan() => new(
        "1.2-plan",
        new ContractSpecificationDto("Shop API", "v1"),
        [
            new PlannedSuiteDto(
                "User Lifecycle",
                "Covers registration and login.",
                true,
                [new ContractEndpointDto("POST", "/users"), new ContractEndpointDto("POST", "/login")],
                [new PlannedScenarioDto("HappyPath", "Standard registration and login")])
        ],
        [
            new ContractWarningDto(
                "EndpointNotCovered",
                "Multipart file upload is not supported.",
                new ContractEndpointDto("POST", "/users/{id}/avatar"))
        ]);

    [Fact]
    public async Task SavePlan_MissingUserClaim_ReturnsUnauthorized()
    {
        var sender = new Mock<ISender>();
        var controller = CreateController(sender.Object, userId: null);

        var result = await controller.SavePlan(Guid.NewGuid(), CreateSamplePlan(), CancellationToken.None);

        Assert.IsType<UnauthorizedObjectResult>(result);
        sender.Verify(s => s.Send(It.IsAny<SavePlannerContractCommand>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task SavePlan_ValidRequest_ReturnsOkWithResponse()
    {
        var userId = Guid.NewGuid();
        var specId = Guid.NewGuid();
        var plan = CreateSamplePlan();
        var expected = new PlannerPlanResponse(
            specId, Guid.NewGuid(), "1.2-plan", plan.Specification, 1, 1, [], plan.Warnings);

        var sender = new Mock<ISender>();
        sender.Setup(s => s.Send(
                It.Is<SavePlannerContractCommand>(c => c.UserId == userId && c.SpecId == specId),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(expected);

        var controller = CreateController(sender.Object, userId);
        var result = await controller.SavePlan(specId, plan, CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result);
        Assert.Equal(expected, ok.Value);
    }

    [Fact]
    public async Task SavePlan_ValidationException_ReturnsBadRequest()
    {
        var sender = new Mock<ISender>();
        sender.Setup(s => s.Send(It.IsAny<SavePlannerContractCommand>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new ValidationException([new ValidationFailure("ContractVersion", "Must be 1.2-plan")]));

        var controller = CreateController(sender.Object, Guid.NewGuid());
        var result = await controller.SavePlan(Guid.NewGuid(), CreateSamplePlan(), CancellationToken.None);

        Assert.IsType<BadRequestObjectResult>(result);
    }

    [Fact]
    public async Task SavePlan_KeyNotFoundException_ReturnsNotFound()
    {
        var sender = new Mock<ISender>();
        sender.Setup(s => s.Send(It.IsAny<SavePlannerContractCommand>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new KeyNotFoundException("Not found"));

        var controller = CreateController(sender.Object, Guid.NewGuid());
        var result = await controller.SavePlan(Guid.NewGuid(), CreateSamplePlan(), CancellationToken.None);

        Assert.IsType<NotFoundObjectResult>(result);
    }

    [Fact]
    public async Task GetPlan_ValidRequest_ReturnsOkWithResponse()
    {
        var userId = Guid.NewGuid();
        var specId = Guid.NewGuid();
        var expected = new PlannerPlanResponse(
            specId, Guid.NewGuid(), "1.2-plan", new ContractSpecificationDto("Shop API", "v1"), 0, 0, [], []);

        var sender = new Mock<ISender>();
        sender.Setup(s => s.Send(
                It.Is<GetPlannerContractQuery>(q => q.UserId == userId && q.SpecId == specId),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(expected);

        var controller = CreateController(sender.Object, userId);
        var result = await controller.GetPlan(specId, CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result);
        Assert.Equal(expected, ok.Value);
    }

    [Fact]
    public async Task GetPlan_KeyNotFoundException_ReturnsNotFound()
    {
        var sender = new Mock<ISender>();
        sender.Setup(s => s.Send(It.IsAny<GetPlannerContractQuery>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new KeyNotFoundException("Not found"));

        var controller = CreateController(sender.Object, Guid.NewGuid());
        var result = await controller.GetPlan(Guid.NewGuid(), CancellationToken.None);

        Assert.IsType<NotFoundObjectResult>(result);
    }
}
