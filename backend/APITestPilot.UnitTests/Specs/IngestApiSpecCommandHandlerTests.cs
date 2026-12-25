using System.Text;
using APITestPilot.Application.Features.Specs.Commands;
using APITestPilot.Application.Features.Specs.DTOs;
using APITestPilot.Application.Interfaces;
using APITestPilot.Application.Validators;
using APITestPilot.UnitTests.Helpers;
using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Moq;

namespace APITestPilot.UnitTests.Specs;

public class IngestApiSpecCommandHandlerTests
{
    private static ParsedOpenApiSpec CreateParsedSpec(string? baseUrl = "https://api.example.com") =>
        new(
            Title: "Test API",
            ApiVersion: "1.0.0",
            OpenApiSpecVersion: "OpenApi3_0",
            BaseUrl: baseUrl,
            NormalizedSpecJson: "{\"openapi\":\"3.0.1\"}",
            EndpointsCount: 1,
            EndpointsSummary:
            [
                new EndpointSummaryDto("GET", "/users", "getUsers", "Get users", ["Users"], true)
            ],
            SecuritySchemes:
            [
                new SecuritySchemeDto("BearerAuth", "Http", "bearer", null, null)
            ]);

    [Fact]
    public async Task Handle_ValidFileUpload_PersistsProjectAndSpecAndReturnsResponse()
    {
        await using var db = TestDbContextFactory.CreateInMemory();
        var downloader = new Mock<ISpecDownloader>();
        var parser = new Mock<IOpenApiParserService>();
        parser.Setup(p => p.ParseAsync(It.IsAny<Stream>(), "petstore", It.IsAny<CancellationToken>()))
            .ReturnsAsync(new OpenApiParseResult(true, null, [], CreateParsedSpec()));

        var handler = new IngestApiSpecCommandHandler(
            downloader.Object,
            parser.Object,
            db,
            new IngestApiSpecValidator());

        var userId = Guid.NewGuid();
        var file = new SpecFileData("petstore.json", 25, () => new MemoryStream(Encoding.UTF8.GetBytes("{}")));
        var command = new IngestApiSpecCommand(userId, file, null);

        var response = await handler.Handle(command, CancellationToken.None);

        Assert.NotEqual(Guid.Empty, response.SpecId);
        Assert.Equal("Test API", response.Title);
        Assert.Equal("1.0.0", response.ApiVersion);
        Assert.Equal("OpenApi3_0", response.OpenApiSpecVersion);
        Assert.Equal("https://api.example.com", response.BaseUrl);
        Assert.Equal(1, response.EndpointsCount);

        var savedSpec = await db.ApiSpecifications.SingleAsync();
        Assert.Equal(userId, savedSpec.UserId);
        Assert.Equal("FileUpload", savedSpec.SourceType);
        Assert.Equal("petstore.json", savedSpec.SourceFileName);
        Assert.Null(savedSpec.SourceUrl);
        Assert.Equal(64, savedSpec.ContentHash.Length);

        var savedProject = await db.Projects.SingleAsync();
        Assert.Equal(userId, savedProject.OwnerUserId);
        Assert.Equal(savedProject.Id, savedSpec.ProjectId);
    }

    [Fact]
    public async Task Handle_UrlSpecWithNullBaseUrl_FallsBackToOriginAuthority()
    {
        await using var db = TestDbContextFactory.CreateInMemory();
        var downloader = new Mock<ISpecDownloader>();
        downloader.Setup(d => d.DownloadAsync("https://skillify-api.runasp.net/swagger/v1/swagger.json", It.IsAny<CancellationToken>()))
            .ReturnsAsync(new MemoryStream(Encoding.UTF8.GetBytes("{}")));

        var parser = new Mock<IOpenApiParserService>();
        parser.Setup(p => p.ParseAsync(It.IsAny<Stream>(), null, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new OpenApiParseResult(true, null, [], CreateParsedSpec(baseUrl: null)));

        var handler = new IngestApiSpecCommandHandler(
            downloader.Object,
            parser.Object,
            db,
            new IngestApiSpecValidator());

        var command = new IngestApiSpecCommand(
            Guid.NewGuid(),
            null,
            "https://skillify-api.runasp.net/swagger/v1/swagger.json");

        var response = await handler.Handle(command, CancellationToken.None);

        Assert.Equal("https://skillify-api.runasp.net", response.BaseUrl);
        var savedSpec = await db.ApiSpecifications.SingleAsync();
        Assert.Equal("Url", savedSpec.SourceType);
        Assert.Equal("https://skillify-api.runasp.net", savedSpec.BaseUrl);
    }

    [Fact]
    public async Task Handle_InvalidInput_ThrowsValidationException()
    {
        await using var db = TestDbContextFactory.CreateInMemory();
        var handler = new IngestApiSpecCommandHandler(
            Mock.Of<ISpecDownloader>(),
            Mock.Of<IOpenApiParserService>(),
            db,
            new IngestApiSpecValidator());

        var command = new IngestApiSpecCommand(Guid.NewGuid(), null, null);

        await Assert.ThrowsAsync<ValidationException>(() => handler.Handle(command, CancellationToken.None));
        Assert.Empty(db.ApiSpecifications);
    }

    [Fact]
    public async Task Handle_OpenApiParseFailure_ThrowsValidationExceptionWithExactErrors()
    {
        await using var db = TestDbContextFactory.CreateInMemory();
        var parser = new Mock<IOpenApiParserService>();
        parser.Setup(p => p.ParseAsync(It.IsAny<Stream>(), "bad", It.IsAny<CancellationToken>()))
            .ReturnsAsync(new OpenApiParseResult(false, "Invalid spec", ["#/paths: Missing paths"], null));

        var handler = new IngestApiSpecCommandHandler(
            Mock.Of<ISpecDownloader>(),
            parser.Object,
            db,
            new IngestApiSpecValidator());

        var file = new SpecFileData("bad.json", 10, () => new MemoryStream(Encoding.UTF8.GetBytes("{}")));
        var command = new IngestApiSpecCommand(Guid.NewGuid(), file, null);

        var ex = await Assert.ThrowsAsync<ValidationException>(() => handler.Handle(command, CancellationToken.None));
        Assert.Contains(ex.Errors, e => e.ErrorMessage == "#/paths: Missing paths");
        Assert.Empty(db.ApiSpecifications);
    }

    [Fact]
    public async Task Handle_SameUserSameContentHash_ReturnsExistingSpecWithoutCreatingDuplicate()
    {
        await using var db = TestDbContextFactory.CreateInMemory();
        var parser = new Mock<IOpenApiParserService>();
        parser.Setup(p => p.ParseAsync(It.IsAny<Stream>(), It.IsAny<string?>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new OpenApiParseResult(true, null, [], CreateParsedSpec()));

        var handler = new IngestApiSpecCommandHandler(
            Mock.Of<ISpecDownloader>(),
            parser.Object,
            db,
            new IngestApiSpecValidator());

        var userId = Guid.NewGuid();
        var file1 = new SpecFileData("shop-v1.json", 25, () => new MemoryStream(Encoding.UTF8.GetBytes("{}")));
        var first = await handler.Handle(new IngestApiSpecCommand(userId, file1, null), CancellationToken.None);

        Assert.False(first.IsDuplicate);
        Assert.False(first.HasSavedPlan);
        Assert.Equal(64, first.ContentHash.Length);

        var file2 = new SpecFileData("shop-copy.yaml", 30, () => new MemoryStream(Encoding.UTF8.GetBytes("{}")));
        var second = await handler.Handle(new IngestApiSpecCommand(userId, file2, null), CancellationToken.None);

        Assert.True(second.IsDuplicate);
        Assert.False(second.HasSavedPlan);
        Assert.Equal(first.SpecId, second.SpecId);
        Assert.Equal(first.ContentHash, second.ContentHash);
        Assert.Single(second.EndpointsSummary);
        Assert.Equal(1, await db.ApiSpecifications.CountAsync());
        Assert.Equal(1, await db.Projects.CountAsync());
    }

    [Fact]
    public async Task Handle_SameUserDuplicateWithSavedPlan_SetsHasSavedPlanTrue()
    {
        await using var db = TestDbContextFactory.CreateInMemory();
        var parser = new Mock<IOpenApiParserService>();
        parser.Setup(p => p.ParseAsync(It.IsAny<Stream>(), It.IsAny<string?>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new OpenApiParseResult(true, null, [], CreateParsedSpec()));

        var handler = new IngestApiSpecCommandHandler(
            Mock.Of<ISpecDownloader>(),
            parser.Object,
            db,
            new IngestApiSpecValidator());

        var userId = Guid.NewGuid();
        var file1 = new SpecFileData("shop.json", 25, () => new MemoryStream(Encoding.UTF8.GetBytes("{}")));
        var first = await handler.Handle(new IngestApiSpecCommand(userId, file1, null), CancellationToken.None);

        var spec = await db.ApiSpecifications.SingleAsync(s => s.Id == first.SpecId);
        db.TestSuites.Add(new APITestPilot.Domain.Entities.TestSuite
        {
            Id = Guid.NewGuid(),
            ProjectId = spec.ProjectId,
            Name = "Users Suite",
            IsParallelSafe = true,
            CreatedByUserId = userId,
            CreatedAt = DateTime.UtcNow,
            IsArchived = false
        });
        await db.SaveChangesAsync();

        var file2 = new SpecFileData("shop.json", 25, () => new MemoryStream(Encoding.UTF8.GetBytes("{}")));
        var second = await handler.Handle(new IngestApiSpecCommand(userId, file2, null), CancellationToken.None);

        Assert.True(second.IsDuplicate);
        Assert.True(second.HasSavedPlan);
        Assert.Equal(first.SpecId, second.SpecId);
    }

    [Fact]
    public async Task Handle_DifferentUserSameContentHash_CreatesSeparateSpec()
    {
        await using var db = TestDbContextFactory.CreateInMemory();
        var parser = new Mock<IOpenApiParserService>();
        parser.Setup(p => p.ParseAsync(It.IsAny<Stream>(), It.IsAny<string?>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new OpenApiParseResult(true, null, [], CreateParsedSpec()));

        var handler = new IngestApiSpecCommandHandler(
            Mock.Of<ISpecDownloader>(),
            parser.Object,
            db,
            new IngestApiSpecValidator());

        var first = await handler.Handle(
            new IngestApiSpecCommand(Guid.NewGuid(), new SpecFileData("shop.json", 25, () => new MemoryStream(Encoding.UTF8.GetBytes("{}"))), null),
            CancellationToken.None);

        var second = await handler.Handle(
            new IngestApiSpecCommand(Guid.NewGuid(), new SpecFileData("shop.json", 25, () => new MemoryStream(Encoding.UTF8.GetBytes("{}"))), null),
            CancellationToken.None);

        Assert.False(second.IsDuplicate);
        Assert.NotEqual(first.SpecId, second.SpecId);
        Assert.Equal(first.ContentHash, second.ContentHash);
        Assert.Equal(2, await db.ApiSpecifications.CountAsync());
    }

    [Fact]
    public async Task Handle_SameUserWithForceTrue_BypassesCacheAndCreatesNewSpec()
    {
        await using var db = TestDbContextFactory.CreateInMemory();
        var parser = new Mock<IOpenApiParserService>();
        parser.Setup(p => p.ParseAsync(It.IsAny<Stream>(), It.IsAny<string?>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new OpenApiParseResult(true, null, [], CreateParsedSpec()));

        var handler = new IngestApiSpecCommandHandler(
            Mock.Of<ISpecDownloader>(),
            parser.Object,
            db,
            new IngestApiSpecValidator());

        var userId = Guid.NewGuid();
        var first = await handler.Handle(
            new IngestApiSpecCommand(userId, new SpecFileData("shop.json", 25, () => new MemoryStream(Encoding.UTF8.GetBytes("{}"))), null),
            CancellationToken.None);

        var second = await handler.Handle(
            new IngestApiSpecCommand(userId, new SpecFileData("shop.json", 25, () => new MemoryStream(Encoding.UTF8.GetBytes("{}"))), null, Force: true),
            CancellationToken.None);

        Assert.False(second.IsDuplicate);
        Assert.NotEqual(first.SpecId, second.SpecId);
        Assert.Equal(2, await db.ApiSpecifications.CountAsync());
    }
}
