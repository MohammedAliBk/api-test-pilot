using System.Security.Claims;
using APITestPilot.Application.Features.Specs.Commands;
using APITestPilot.Application.Features.Specs.DTOs;
using APITestPilot.Controllers;
using FluentValidation;
using FluentValidation.Results;
using MediatR;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using Moq;

namespace APITestPilot.UnitTests.Specs;

public class SpecsControllerTests
{
    private static SpecsController CreateController(ISender sender, Guid? userId = null)
    {
        var controller = new SpecsController(sender, Mock.Of<ILogger<SpecsController>>());
        var identity = userId.HasValue
            ? new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, userId.Value.ToString())], "TestAuth")
            : new ClaimsIdentity();

        controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext { User = new ClaimsPrincipal(identity) }
        };
        return controller;
    }

    [Fact]
    public async Task Ingest_MissingUserClaim_ReturnsUnauthorized()
    {
        var sender = new Mock<ISender>();
        var controller = CreateController(sender.Object, userId: null);

        var result = await controller.Ingest(new IngestApiSpecRequest(), cancellationToken: CancellationToken.None);

        Assert.IsType<UnauthorizedObjectResult>(result);
        sender.Verify(s => s.Send(It.IsAny<IngestApiSpecCommand>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Ingest_ValidRequest_ReturnsOkWithResponse()
    {
        var userId = Guid.NewGuid();
        var expected = new IngestApiSpecResponse(
            Guid.NewGuid(), "Test API", "1.0.0", "OpenApi3_0", "https://api.example.com", 2, [], []);

        var sender = new Mock<ISender>();
        sender.Setup(s => s.Send(It.Is<IngestApiSpecCommand>(c => c.UserId == userId), It.IsAny<CancellationToken>()))
            .ReturnsAsync(expected);

        var controller = CreateController(sender.Object, userId);
        var result = await controller.Ingest(
            new IngestApiSpecRequest { Url = "https://api.example.com/swagger.json" },
            cancellationToken: CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result);
        Assert.Equal(expected, ok.Value);
    }

    [Fact]
    public async Task Ingest_ValidationException_ReturnsBadRequest()
    {
        var sender = new Mock<ISender>();
        sender.Setup(s => s.Send(It.IsAny<IngestApiSpecCommand>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new ValidationException([new ValidationFailure("Url", "Invalid URL")]));

        var controller = CreateController(sender.Object, Guid.NewGuid());
        var result = await controller.Ingest(new IngestApiSpecRequest { Url = "http://localhost" }, cancellationToken: CancellationToken.None);

        Assert.IsType<BadRequestObjectResult>(result);
    }

    [Fact]
    public async Task Ingest_HttpRequestException_ReturnsBadRequest()
    {
        var sender = new Mock<ISender>();
        sender.Setup(s => s.Send(It.IsAny<IngestApiSpecCommand>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new HttpRequestException("Connection refused"));

        var controller = CreateController(sender.Object, Guid.NewGuid());
        var result = await controller.Ingest(new IngestApiSpecRequest { Url = "https://example.com/spec.json" }, cancellationToken: CancellationToken.None);

        Assert.IsType<BadRequestObjectResult>(result);
    }

    [Fact]
    public async Task Ingest_ForceQueryParam_IsForwardedToCommand()
    {
        var userId = Guid.NewGuid();
        var expected = new IngestApiSpecResponse(
            Guid.NewGuid(), "Test API", "1.0.0", "OpenApi3_0", "https://api.example.com", 2, [], []);

        var sender = new Mock<ISender>();
        sender.Setup(s => s.Send(
                It.Is<IngestApiSpecCommand>(c => c.UserId == userId && c.Force),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(expected);

        var controller = CreateController(sender.Object, userId);
        var result = await controller.Ingest(
            new IngestApiSpecRequest { Url = "https://api.example.com/swagger.json" },
            force: true,
            cancellationToken: CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result);
        Assert.Equal(expected, ok.Value);
    }
}
