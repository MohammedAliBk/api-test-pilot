using APITestPilot.Application.Features.Auth.DTOs;
using APITestPilot.Application.Interfaces;
using APITestPilot.Domain.Entities;
using APITestPilot.Domain.Enums;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace APITestPilot.Application.Features.Auth.Commands;

public record ForgotPasswordCommand(
    string Email
) : IRequest<RegisterResponse>;

public class ForgotPasswordCommandHandler : IRequestHandler<ForgotPasswordCommand, RegisterResponse>
{
    private readonly IAPITestPilotDbContext _context;
    private readonly IEmailService _emailService;
    private readonly IValidator<ForgotPasswordCommand> _validator;

    public ForgotPasswordCommandHandler(
        IAPITestPilotDbContext context,
        IEmailService emailService,
        IValidator<ForgotPasswordCommand> validator)
    {
        _context = context;
        _emailService = emailService;
        _validator = validator;
    }

    public async Task<RegisterResponse> Handle(ForgotPasswordCommand request, CancellationToken cancellationToken)
    {
        var validationResult = await _validator.ValidateAsync(request, cancellationToken);
        if (!validationResult.IsValid)
        {
            throw new ValidationException(validationResult.Errors);
        }

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var user = await _context.Users
            .FirstOrDefaultAsync(u => u.Email.ToLower() == normalizedEmail, cancellationToken);

        // Verify the email is registered before sending an email so we don't waste email quota.
        if (user == null || !user.IsActive)
        {
            throw new KeyNotFoundException("No active account found with this email address.");
        }

        var now = DateTime.UtcNow;
        var activeOtps = await _context.EmailVerificationOtps
            .Where(o => o.UserId == user.Id && o.Purpose == OtpPurpose.PasswordReset && o.ConsumedAt == null)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync(cancellationToken);

        var latestOtp = activeOtps.FirstOrDefault();
        if (latestOtp != null && latestOtp.CreatedAt > now.AddSeconds(-OtpHelper.ResendCooldownSeconds))
        {
            throw new InvalidOperationException(
                $"Please wait {OtpHelper.ResendCooldownSeconds} seconds before requesting another password reset code.");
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
            Purpose = OtpPurpose.PasswordReset,
            OtpHash = OtpHelper.HashOtp(otpCode),
            CreatedAt = now,
            ExpiresAt = now.AddMinutes(OtpHelper.PasswordResetOtpExpiryMinutes),
            AttemptCount = 0
        };

        _context.EmailVerificationOtps.Add(otp);
        await _context.SaveChangesAsync(cancellationToken);

        await _emailService.SendPasswordResetOtpEmailAsync(user.Email, user.DisplayName, otpCode, cancellationToken);

        return new RegisterResponse(
            Email: user.Email,
            Message: "A 6-digit password reset code has been sent to your email. It expires in 5 minutes."
        );
    }
}
