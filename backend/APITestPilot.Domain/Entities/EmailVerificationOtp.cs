using APITestPilot.Domain.Enums;

namespace APITestPilot.Domain.Entities;

public class EmailVerificationOtp
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public OtpPurpose Purpose { get; set; } = OtpPurpose.EmailVerification;
    public string OtpHash { get; set; } = null!;
    public DateTime CreatedAt { get; set; }
    public DateTime ExpiresAt { get; set; }
    public DateTime? ConsumedAt { get; set; }
    public int AttemptCount { get; set; }
    public User User { get; set; } = null!;
}
