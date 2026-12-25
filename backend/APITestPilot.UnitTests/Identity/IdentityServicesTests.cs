using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using APITestPilot.Domain.Entities;
using APITestPilot.Infrastructure.Identity;
using Microsoft.Extensions.Configuration;

namespace APITestPilot.UnitTests.Identity;

public class IdentityServicesTests
{
    [Fact]
    public void PasswordHasher_HashAndVerify_WorksCorrectly()
    {
        var hasher = new PasswordHasher();
        var hash = hasher.HashPassword("MySecretPass1!");

        Assert.NotEqual("MySecretPass1!", hash);
        Assert.True(hasher.VerifyPassword("MySecretPass1!", hash));
        Assert.False(hasher.VerifyPassword("WrongPassword", hash));
    }

    [Fact]
    public void JwtTokenGenerator_GeneratesValidJwtWithExpectedClaims()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:SecretKey"] = "SuperSecretTestKey_AtLeast32CharactersLong_12345",
                ["Jwt:Issuer"] = "APITestPilot.Test",
                ["Jwt:Audience"] = "APITestPilot.Client",
                ["Jwt:AccessTokenMinutes"] = "15",
                ["Jwt:RefreshTokenDays"] = "7"
            })
            .Build();

        var generator = new JwtTokenGenerator(config);
        var user = new User
        {
            Id = Guid.NewGuid(),
            Email = "tester@example.com",
            DisplayName = "Tester"
        };

        var jwtString = generator.GenerateToken(user);
        var parsed = new JwtSecurityTokenHandler().ReadJwtToken(jwtString);

        Assert.Equal("APITestPilot.Test", parsed.Issuer);
        Assert.Contains("APITestPilot.Client", parsed.Audiences);
        Assert.Equal(user.Id.ToString(), parsed.Claims.First(c => c.Type == ClaimTypes.NameIdentifier).Value);
        Assert.Equal("tester@example.com", parsed.Claims.First(c => c.Type == ClaimTypes.Email).Value);
        Assert.Equal("Tester", parsed.Claims.First(c => c.Type == "name").Value);
    }

    [Fact]
    public void JwtTokenGenerator_GenerateRefreshToken_ReturnsRawAndHashedToken()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { ["Jwt:RefreshTokenDays"] = "7" })
            .Build();

        var generator = new JwtTokenGenerator(config);
        var (token, tokenHash, expiresAt) = generator.GenerateRefreshToken();

        Assert.False(string.IsNullOrWhiteSpace(token));
        Assert.Equal(64, tokenHash.Length);
        Assert.Equal(JwtTokenGenerator.HashToken(token), tokenHash);
        Assert.True(expiresAt > DateTime.UtcNow.AddDays(6));
    }
}
