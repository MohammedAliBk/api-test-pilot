using APITestPilot.Application.Features.Auth.Commands;
using APITestPilot.Application.Validators;

namespace APITestPilot.UnitTests.Auth;

public class AuthValidatorsTests
{
    [Fact]
    public void RegisterValidator_ValidCommand_Passes()
    {
        var validator = new RegisterCommandValidator();
        var cmd = new RegisterCommand("user@example.com", "StrongPass1!", "Test User");

        var result = validator.Validate(cmd);

        Assert.True(result.IsValid);
    }

    [Theory]
    [InlineData("", "StrongPass1!", "Test User")]
    [InlineData("invalid-email", "StrongPass1!", "Test User")]
    [InlineData("user@example.com", "weak", "Test User")]
    [InlineData("user@example.com", "StrongPass1!", "")]
    public void RegisterValidator_InvalidInputs_Fails(string email, string password, string displayName)
    {
        var validator = new RegisterCommandValidator();
        var cmd = new RegisterCommand(email, password, displayName);

        var result = validator.Validate(cmd);

        Assert.False(result.IsValid);
    }

    [Fact]
    public void LoginValidator_ValidCommand_Passes()
    {
        var validator = new LoginCommandValidator();
        var result = validator.Validate(new LoginCommand("user@example.com", "anypass"));

        Assert.True(result.IsValid);
    }

    [Theory]
    [InlineData("123456", true)]
    [InlineData("12345", false)]
    [InlineData("abcdef", false)]
    [InlineData("", false)]
    public void VerifyOtpValidator_Checks6DigitOtp(string otp, bool expectedValid)
    {
        var validator = new VerifyOtpCommandValidator();
        var result = validator.Validate(new VerifyOtpCommand("user@example.com", otp));

        Assert.Equal(expectedValid, result.IsValid);
    }

    [Fact]
    public void ResetPasswordValidator_MismatchedPasswords_Fails()
    {
        var validator = new ResetPasswordCommandValidator();
        var cmd = new ResetPasswordCommand("user@example.com", "123456", "StrongPass1!", "Different1!");

        var result = validator.Validate(cmd);

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(ResetPasswordCommand.ConfirmPassword));
    }
}
