using APITestPilot.Application.Features.Auth.DTOs;
using APITestPilot.Application.Interfaces;
using APITestPilot.Domain.Entities;
using APITestPilot.Domain.Enums;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace APITestPilot.Application.Features.Auth.Commands;

public record ResendOtpCommand(
    string Email
) : IRequest<RegisterResponse>;

public class ResendOtpCommandHandler : IRequestHandler<ResendOtpCommand, RegisterResponse>
{
    private readonly IAPITestPilotDbContext _context;
    private readonly IEmailService _emailService;
    private readonly IValidator<ResendOtpCommand> _validator;

    public ResendOtpCommandHandler(
        IAPITestPilotDbContext context,
        IEmailService emailService,
        IValidator<ResendOtpCommand> validator)
    {
        _context = context;
        _emailService = emailService;
        _validator = validator;
    }

    public async Task<RegisterResponse> Handle(ResendOtpCommand request, CancellationToken cancellationToken)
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
            throw new UnauthorizedAccessException("No active account found with this email.");
        }

        if (user.IsEmailVerified)
        {
            throw new InvalidOperationException("Email is already verified. Please log in.");
        }

        var now = DateTime.UtcNow;
        var activeOtps = await _context.EmailVerificationOtps
            .Where(o => o.UserId == user.Id && o.Purpose == OtpPurpose.EmailVerification && o.ConsumedAt == null)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync(cancellationToken);

        var latestOtp = activeOtps.FirstOrDefault();
        if (latestOtp != null && latestOtp.CreatedAt > now.AddSeconds(-OtpHelper.ResendCooldownSeconds))
        {
            throw new InvalidOperationException(
                $"Please wait {OtpHelper.ResendCooldownSeconds} seconds before requesting a new verification code.");
        }

        foreach (var existing in activeOtps)
        {
            existing.ConsumedAt = now;
        }

        var otpCode = OtpHelper.GenerateOtpCode();
        var otp = new EmailVerificationOtp
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            OtpHash = OtpHelper.HashOtp(otpCode),
            CreatedAt = now,
            ExpiresAt = now.AddMinutes(OtpHelper.OtpExpiryMinutes),
            AttemptCount = 0
        };

        _context.EmailVerificationOtps.Add(otp);
        await _context.SaveChangesAsync(cancellationToken);

        await _emailService.SendOtpEmailAsync(user.Email, user.DisplayName, otpCode, cancellationToken);

        return new RegisterResponse(
            Email: user.Email,
            Message: "A new 6-digit verification code has been sent to your email."
        );
    }
}
