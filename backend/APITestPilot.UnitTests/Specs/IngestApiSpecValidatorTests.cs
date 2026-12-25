using APITestPilot.Application.Features.Specs.Commands;
using APITestPilot.Application.Features.Specs.DTOs;
using APITestPilot.Application.Validators;

namespace APITestPilot.UnitTests.Specs;

public class IngestApiSpecValidatorTests
{
    private readonly IngestApiSpecValidator _validator = new();
    private readonly Guid _validUserId = Guid.NewGuid();

    private static SpecFileData CreateFile(string name = "openapi.json", long length = 1024) =>
        new(name, length, () => new MemoryStream(new byte[Math.Min(length, 16)]));

    [Fact]
    public void Validate_Fails_WhenUserIdIsEmpty()
    {
        var cmd = new IngestApiSpecCommand(Guid.Empty, CreateFile(), null);

        var result = _validator.Validate(cmd);

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(IngestApiSpecCommand.UserId));
    }

    [Fact]
    public void Validate_Fails_WhenBothFileAndUrlAreMissing()
    {
        var cmd = new IngestApiSpecCommand(_validUserId, null, null);

        var result = _validator.Validate(cmd);

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.ErrorMessage.Contains("either a specification file or a URL"));
    }

    [Fact]
    public void Validate_Fails_WhenBothFileAndUrlAreProvided()
    {
        var cmd = new IngestApiSpecCommand(_validUserId, CreateFile(), "https://petstore3.swagger.io/api/v3/openapi.json");

        var result = _validator.Validate(cmd);

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.ErrorMessage.Contains("not both"));
    }

    [Theory]
    [InlineData("spec.json")]
    [InlineData("spec.yaml")]
    [InlineData("spec.yml")]
    [InlineData("SPEC.YAML")]
    public void Validate_Succeeds_ForValidFileExtensions(string fileName)
    {
        var cmd = new IngestApiSpecCommand(_validUserId, CreateFile(fileName, 512), null);

        var result = _validator.Validate(cmd);

        Assert.True(result.IsValid);
    }

    [Theory]
    [InlineData("spec.txt")]
    [InlineData("spec.xml")]
    [InlineData("spec")]
    public void Validate_Fails_ForUnsupportedFileExtensions(string fileName)
    {
        var cmd = new IngestApiSpecCommand(_validUserId, CreateFile(fileName, 512), null);

        var result = _validator.Validate(cmd);

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.ErrorMessage.Contains(".json, .yaml, and .yml"));
    }

    [Fact]
    public void Validate_Fails_WhenFileIsEmpty()
    {
        var cmd = new IngestApiSpecCommand(_validUserId, CreateFile("spec.json", 0), null);

        var result = _validator.Validate(cmd);

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.ErrorMessage.Contains("must not be empty"));
    }

    [Fact]
    public void Validate_Fails_WhenFileExceeds5Mb()
    {
        var cmd = new IngestApiSpecCommand(_validUserId, CreateFile("spec.json", IngestApiSpecValidator.MaxFileSizeBytes + 1), null);

        var result = _validator.Validate(cmd);

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.ErrorMessage.Contains("5 MB"));
    }

    [Fact]
    public void Validate_Succeeds_ForPublicHttpsUrl()
    {
        var cmd = new IngestApiSpecCommand(_validUserId, null, "https://petstore3.swagger.io/api/v3/openapi.json");

        var result = _validator.Validate(cmd);

        Assert.True(result.IsValid);
    }

    [Theory]
    [InlineData("http://petstore3.swagger.io/api/v3/openapi.json")]
    [InlineData("ftp://example.com/openapi.json")]
    [InlineData("not-a-valid-url")]
    [InlineData("https://localhost/swagger.json")]
    [InlineData("https://api.localhost/swagger.json")]
    [InlineData("https://127.0.0.1/swagger.json")]
    [InlineData("https://[::1]/swagger.json")]
    [InlineData("https://10.0.0.5/swagger.json")]
    [InlineData("https://172.16.0.1/swagger.json")]
    [InlineData("https://172.31.255.1/swagger.json")]
    [InlineData("https://192.168.1.10/swagger.json")]
    [InlineData("https://169.254.169.254/latest/meta-data/")]
    public void Validate_Fails_ForNonHttpsOrSsrfUrls(string url)
    {
        var cmd = new IngestApiSpecCommand(_validUserId, null, url);

        var result = _validator.Validate(cmd);

        Assert.False(result.IsValid);
    }
}
