using APITestPilot.Application.Features.Auth.DTOs;
using APITestPilot.Application.Interfaces;
using APITestPilot.Domain.Entities;
using APITestPilot.Domain.Enums;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace APITestPilot.Application.Features.Auth.Commands;

public record VerifyOtpCommand(
    string Email,
    string OtpCode
) : IRequest<AuthResponse>;

public class VerifyOtpCommandHandler : IRequestHandler<VerifyOtpCommand, AuthResponse>
{
    private readonly IAPITestPilotDbContext _context;
    private readonly IJwtTokenGenerator _jwtTokenGenerator;
    private readonly IEmailService _emailService;
    private readonly IValidator<VerifyOtpCommand> _validator;
    private readonly ILogger<VerifyOtpCommandHandler> _logger;

    public VerifyOtpCommandHandler(
        IAPITestPilotDbContext context,
        IJwtTokenGenerator jwtTokenGenerator,
        IEmailService emailService,
        IValidator<VerifyOtpCommand> validator,
        ILogger<VerifyOtpCommandHandler> logger)
    {
        _context = context;
        _jwtTokenGenerator = jwtTokenGenerator;
        _emailService = emailService;
        _validator = validator;
        _logger = logger;
    }

    public async Task<AuthResponse> Handle(VerifyOtpCommand request, CancellationToken cancellationToken)
    {
        var validationResult = await _validator.ValidateAsync(request, cancellationToken);
        if (!validationResult.IsValid)
        {
            throw new ValidationException(validationResult.Errors);
        }

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var user = await _context.Users
            .FirstOrDefaultAsync(u => u.Email.ToLower() == normalizedEmail, cancellationToken);

        if (user == null || !user.IsActive)
        {
            throw new UnauthorizedAccessException("Invalid email or verification code.");
        }

        if (user.IsEmailVerified)
        {
            throw new InvalidOperationException("Email is already verified. Please log in.");
        }

        var now = DateTime.UtcNow;
        var otp = await _context.EmailVerificationOtps
            .Where(o => o.UserId == user.Id && o.Purpose == OtpPurpose.EmailVerification && o.ConsumedAt == null)
            .OrderByDescending(o => o.CreatedAt)
            .FirstOrDefaultAsync(cancellationToken);

        if (otp == null || otp.ExpiresAt <= now)
        {
            throw new UnauthorizedAccessException("Verification code is invalid or has expired.");
        }

        if (otp.AttemptCount >= OtpHelper.MaxVerificationAttempts)
        {
            throw new UnauthorizedAccessException("Maximum verification attempts exceeded. Please request a new code.");
        }

        if (!OtpHelper.VerifyOtpHash(request.OtpCode, otp.OtpHash))
        {
            otp.AttemptCount += 1;
            await _context.SaveChangesAsync(cancellationToken);
            throw new UnauthorizedAccessException("Invalid verification code.");
        }

        otp.ConsumedAt = now;
        user.IsEmailVerified = true;
        user.UpdatedAt = now;

        var (rawRefreshToken, tokenHash, expiresAt) = _jwtTokenGenerator.GenerateRefreshToken();
        var refreshToken = new RefreshToken
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            TokenHash = tokenHash,
            CreatedAt = now,
            ExpiresAt = expiresAt
        };

        _context.RefreshTokens.Add(refreshToken);
        await _context.SaveChangesAsync(cancellationToken);

        try
        {
            await _emailService.SendWelcomeEmailAsync(user.Email, user.DisplayName, cancellationToken);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to send welcome email to {Email} after OTP verification.", user.Email);
        }

        var token = _jwtTokenGenerator.GenerateToken(user);

        return new AuthResponse(
            Token: token,
            RefreshToken: rawRefreshToken,
            RefreshTokenExpiresAt: expiresAt,
            User: new UserDto(user.Id, user.Email, user.DisplayName, user.AuthProvider)
        );
    }
}
