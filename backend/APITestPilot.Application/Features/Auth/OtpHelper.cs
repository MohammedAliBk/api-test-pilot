using System.Security.Cryptography;
using System.Text;

namespace APITestPilot.Application.Features.Auth;

internal static class OtpHelper
{
    public const int OtpExpiryMinutes = 10;
    public const int PasswordResetOtpExpiryMinutes = 5;
    public const int MaxVerificationAttempts = 5;
    public const int ResendCooldownSeconds = 60;

    public static string GenerateOtpCode()
        => RandomNumberGenerator.GetInt32(0, 1_000_000).ToString("D6");

    public static string HashOtp(string otpCode)
        => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(otpCode.Trim())));

    public static bool VerifyOtpHash(string otpCode, string storedHash)
    {
        var computed = Encoding.UTF8.GetBytes(HashOtp(otpCode));
        var stored = Encoding.UTF8.GetBytes(storedHash);
        return computed.Length == stored.Length && CryptographicOperations.FixedTimeEquals(computed, stored);
    }
}
