namespace APITestPilot.Application.Interfaces;

/// <summary>
/// Sends transactional authentication emails (OTP verification and welcome messages).
/// </summary>
public interface IEmailService
{
    /// <summary>
    /// Sends a 6-digit email verification OTP to a newly registered user.
    /// </summary>
    Task SendOtpEmailAsync(string toEmail, string displayName, string otpCode, CancellationToken cancellationToken = default);

    /// <summary>
    /// Sends a 6-digit password reset OTP (expires in 5 minutes) to an existing user.
    /// </summary>
    Task SendPasswordResetOtpEmailAsync(string toEmail, string displayName, string otpCode, CancellationToken cancellationToken = default);

    /// <summary>
    /// Sends a welcome email after account verification or first-time OAuth registration.
    /// </summary>
    Task SendWelcomeEmailAsync(string toEmail, string displayName, CancellationToken cancellationToken = default);
}
