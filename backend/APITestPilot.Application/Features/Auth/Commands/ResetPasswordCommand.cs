using APITestPilot.Application.Features.Auth.DTOs;
using APITestPilot.Application.Interfaces;
using APITestPilot.Domain.Enums;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace APITestPilot.Application.Features.Auth.Commands;

public record ResetPasswordCommand(
    string Email,
    string OtpCode,
    string NewPassword,
    string ConfirmPassword
) : IRequest<ResetPasswordResponse>;

public class ResetPasswordCommandHandler : IRequestHandler<ResetPasswordCommand, ResetPasswordResponse>
{
    private readonly IAPITestPilotDbContext _context;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IValidator<ResetPasswordCommand> _validator;

    public ResetPasswordCommandHandler(
        IAPITestPilotDbContext context,
        IPasswordHasher passwordHasher,
        IValidator<ResetPasswordCommand> validator)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _validator = validator;
    }

    public async Task<ResetPasswordResponse> Handle(ResetPasswordCommand request, CancellationToken cancellationToken)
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

        var now = DateTime.UtcNow;
        var otp = await _context.EmailVerificationOtps
            .Where(o => o.UserId == user.Id && o.Purpose == OtpPurpose.PasswordReset && o.ConsumedAt == null)
            .OrderByDescending(o => o.CreatedAt)
            .FirstOrDefaultAsync(cancellationToken);

        if (otp == null || otp.ExpiresAt <= now)
        {
            throw new UnauthorizedAccessException("Password reset code is invalid or has expired.");
        }

        if (otp.AttemptCount >= OtpHelper.MaxVerificationAttempts)
        {
            throw new UnauthorizedAccessException("Maximum verification attempts exceeded. Please request a new code.");
        }

        if (!OtpHelper.VerifyOtpHash(request.OtpCode, otp.OtpHash))
        {
            otp.AttemptCount += 1;
            await _context.SaveChangesAsync(cancellationToken);
            throw new UnauthorizedAccessException("Invalid password reset code.");
        }

        otp.ConsumedAt = now;
        user.PasswordHash = _passwordHasher.HashPassword(request.NewPassword);
        user.UpdatedAt = now;

        // Revoke active refresh tokens so old sessions cannot bypass the password change.
        var activeTokens = await _context.RefreshTokens
            .Where(rt => rt.UserId == user.Id && rt.RevokedAt == null && rt.ExpiresAt > now)
            .ToListAsync(cancellationToken);

        foreach (var refreshToken in activeTokens)
        {
            refreshToken.RevokedAt = now;
        }

        await _context.SaveChangesAsync(cancellationToken);

        return new ResetPasswordResponse("Password has been reset successfully. You can now log in with your new password.");
    }
}
