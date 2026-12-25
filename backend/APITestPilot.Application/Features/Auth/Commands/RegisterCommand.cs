using APITestPilot.Application.Features.Auth.DTOs;
using APITestPilot.Application.Interfaces;
using APITestPilot.Domain.Entities;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace APITestPilot.Application.Features.Auth.Commands;

public record RegisterCommand(
    string Email,
    string Password,
    string DisplayName
) : IRequest<RegisterResponse>;

public class RegisterCommandHandler : IRequestHandler<RegisterCommand, RegisterResponse>
{
    private readonly IAPITestPilotDbContext _context;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IEmailService _emailService;
    private readonly IValidator<RegisterCommand> _validator;

    public RegisterCommandHandler(
        IAPITestPilotDbContext context,
        IPasswordHasher passwordHasher,
        IEmailService emailService,
        IValidator<RegisterCommand> validator)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _emailService = emailService;
        _validator = validator;
    }

    public async Task<RegisterResponse> Handle(RegisterCommand request, CancellationToken cancellationToken)
    {
        var validationResult = await _validator.ValidateAsync(request, cancellationToken);
        if (!validationResult.IsValid)
        {
            throw new ValidationException(validationResult.Errors);
        }

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();

        var emailExists = await _context.Users
            .AnyAsync(u => u.Email.ToLower() == normalizedEmail, cancellationToken);

        if (emailExists)
        {
            throw new InvalidOperationException($"User with email '{request.Email}' already exists.");
        }

        var passwordHash = _passwordHasher.HashPassword(request.Password);
        var now = DateTime.UtcNow;

        var user = new User
        {
            Id = Guid.NewGuid(),
            Email = request.Email.Trim(),
            DisplayName = request.DisplayName.Trim(),
            PasswordHash = passwordHash,
            AuthProvider = "Local",
            CreatedAt = now,
            IsActive = true,
            IsEmailVerified = false
        };

        _context.Users.Add(user);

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
            Message: "Registration successful. Please check your email for the 6-digit verification code."
        );
    }
}
