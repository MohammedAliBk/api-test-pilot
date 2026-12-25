using APITestPilot.Application.Features.Auth;
using APITestPilot.Application.Features.Auth.Commands;
using APITestPilot.Application.Interfaces;
using APITestPilot.Application.Validators;
using APITestPilot.Domain.Entities;
using APITestPilot.Domain.Enums;
using APITestPilot.UnitTests.Helpers;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Moq;

namespace APITestPilot.UnitTests.Auth;

public class AuthCommandHandlerTests
{
    [Fact]
    public async Task RegisterHandler_NewUser_CreatesUserAndOtpAndSendsEmail()
    {
        await using var db = TestDbContextFactory.CreateInMemory();
        var hasher = new Mock<IPasswordHasher>();
        hasher.Setup(h => h.HashPassword("StrongPass1!")).Returns("hashed-pw");

        var emailService = new Mock<IEmailService>();
        var handler = new RegisterCommandHandler(db, hasher.Object, emailService.Object, new RegisterCommandValidator());

        var response = await handler.Handle(
            new RegisterCommand("ahmed@example.com", "StrongPass1!", "Ahmed"),
            CancellationToken.None);

        Assert.Equal("ahmed@example.com", response.Email);
        var user = await db.Users.SingleAsync();
        Assert.False(user.IsEmailVerified);
        Assert.Equal("hashed-pw", user.PasswordHash);
        Assert.Single(db.EmailVerificationOtps);
        emailService.Verify(e => e.SendOtpEmailAsync("ahmed@example.com", "Ahmed", It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task RegisterHandler_DuplicateEmail_ThrowsInvalidOperationException()
    {
        await using var db = TestDbContextFactory.CreateInMemory();
        db.Users.Add(new User
        {
            Id = Guid.NewGuid(),
            Email = "ahmed@example.com",
            DisplayName = "Ahmed",
            AuthProvider = "Local",
            IsActive = true
        });
        await db.SaveChangesAsync();

        var handler = new RegisterCommandHandler(
            db,
            Mock.Of<IPasswordHasher>(),
            Mock.Of<IEmailService>(),
            new RegisterCommandValidator());

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            handler.Handle(new RegisterCommand("AHMED@example.com", "StrongPass1!", "Ahmed"), CancellationToken.None));
    }

    [Fact]
    public async Task LoginHandler_VerifiedActiveUser_ReturnsTokens()
    {
        await using var db = TestDbContextFactory.CreateInMemory();
        var user = new User
        {
            Id = Guid.NewGuid(),
            Email = "user@example.com",
            DisplayName = "User",
            PasswordHash = "hashed",
            AuthProvider = "Local",
            IsActive = true,
            IsEmailVerified = true
        };
        db.Users.Add(user);
        await db.SaveChangesAsync();

        var hasher = new Mock<IPasswordHasher>();
        hasher.Setup(h => h.VerifyPassword("Pass123!", "hashed")).Returns(true);

        var jwt = new Mock<IJwtTokenGenerator>();
        jwt.Setup(j => j.GenerateToken(user)).Returns("jwt-access-token");
        jwt.Setup(j => j.GenerateRefreshToken()).Returns(("raw-refresh", "hash-refresh", DateTime.UtcNow.AddDays(7)));

        var handler = new LoginCommandHandler(db, hasher.Object, jwt.Object, new LoginCommandValidator());
        var result = await handler.Handle(new LoginCommand("user@example.com", "Pass123!"), CancellationToken.None);

        Assert.Equal("jwt-access-token", result.Token);
        Assert.Equal("raw-refresh", result.RefreshToken);
        Assert.Single(db.RefreshTokens);
    }

    [Fact]
    public async Task LoginHandler_UnverifiedUser_ThrowsUnauthorizedAccessException()
    {
        await using var db = TestDbContextFactory.CreateInMemory();
        db.Users.Add(new User
        {
            Id = Guid.NewGuid(),
            Email = "user@example.com",
            DisplayName = "User",
            PasswordHash = "hashed",
            AuthProvider = "Local",
            IsActive = true,
            IsEmailVerified = false
        });
        await db.SaveChangesAsync();

        var hasher = new Mock<IPasswordHasher>();
        hasher.Setup(h => h.VerifyPassword("Pass123!", "hashed")).Returns(true);

        var handler = new LoginCommandHandler(db, hasher.Object, Mock.Of<IJwtTokenGenerator>(), new LoginCommandValidator());

        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            handler.Handle(new LoginCommand("user@example.com", "Pass123!"), CancellationToken.None));
    }

    [Fact]
    public async Task VerifyOtpHandler_ValidOtp_VerifiesUserAndIssuesTokens()
    {
        await using var db = TestDbContextFactory.CreateInMemory();
        var user = new User
        {
            Id = Guid.NewGuid(),
            Email = "user@example.com",
            DisplayName = "User",
            AuthProvider = "Local",
            IsActive = true,
            IsEmailVerified = false
        };
        db.Users.Add(user);
        db.EmailVerificationOtps.Add(new EmailVerificationOtp
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            Purpose = OtpPurpose.EmailVerification,
            OtpHash = Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes("123456"))),
            CreatedAt = DateTime.UtcNow,
            ExpiresAt = DateTime.UtcNow.AddMinutes(10)
        });
        await db.SaveChangesAsync();

        var jwt = new Mock<IJwtTokenGenerator>();
        jwt.Setup(j => j.GenerateToken(user)).Returns("jwt-token");
        jwt.Setup(j => j.GenerateRefreshToken()).Returns(("raw-refresh", "hash-refresh", DateTime.UtcNow.AddDays(7)));

        var handler = new VerifyOtpCommandHandler(
            db,
            jwt.Object,
            Mock.Of<IEmailService>(),
            new VerifyOtpCommandValidator(),
            Mock.Of<ILogger<VerifyOtpCommandHandler>>());

        var result = await handler.Handle(new VerifyOtpCommand("user@example.com", "123456"), CancellationToken.None);

        Assert.Equal("jwt-token", result.Token);
        Assert.True((await db.Users.SingleAsync()).IsEmailVerified);
    }
}
