using System.Net;
using System.Net.Sockets;
using APITestPilot.Application.Features.Specs.Commands;
using FluentValidation;

namespace APITestPilot.Application.Validators;

public class IngestApiSpecValidator : AbstractValidator<IngestApiSpecCommand>
{
    public const long MaxFileSizeBytes = 5 * 1024 * 1024; // 5 MB
    private static readonly string[] AllowedExtensions = [".json", ".yaml", ".yml"];

    public IngestApiSpecValidator()
    {
        RuleFor(x => x.UserId)
            .NotEmpty().WithMessage("Authenticated user ID is required.");

        RuleFor(x => x)
            .Must(x => HasFile(x) ^ HasUrl(x))
            .WithName("Input")
            .WithMessage("Provide either a specification file or a URL, not both and not neither.");

        When(HasFile, () =>
        {
            RuleFor(x => x.File!.Length)
                .GreaterThan(0).WithMessage("Uploaded file must not be empty.")
                .LessThanOrEqualTo(MaxFileSizeBytes)
                .WithMessage($"Uploaded file size must not exceed {MaxFileSizeBytes / (1024 * 1024)} MB.");

            RuleFor(x => x.File!.FileName)
                .Must(HasAllowedExtension)
                .WithMessage("Only .json, .yaml, and .yml files are supported.");
        });

        When(HasUrl, () =>
        {
            RuleFor(x => x.Url!)
                .Must(BeValidPublicHttpsUrl)
                .WithMessage("URL must be a valid public https:// URI and cannot target localhost or private/link-local IP ranges.");
        });
    }

    private static bool HasFile(IngestApiSpecCommand cmd) => cmd.File is not null;
    private static bool HasUrl(IngestApiSpecCommand cmd) => !string.IsNullOrWhiteSpace(cmd.Url);

    private static bool HasAllowedExtension(string? fileName)
    {
        if (string.IsNullOrWhiteSpace(fileName))
            return false;

        var ext = Path.GetExtension(fileName);
        return !string.IsNullOrEmpty(ext) &&
               AllowedExtensions.Contains(ext, StringComparer.OrdinalIgnoreCase);
    }

    public static bool BeValidPublicHttpsUrl(string? url)
    {
        if (string.IsNullOrWhiteSpace(url))
            return false;

        if (!Uri.TryCreate(url.Trim(), UriKind.Absolute, out var uri))
            return false;

        if (!string.Equals(uri.Scheme, Uri.UriSchemeHttps, StringComparison.OrdinalIgnoreCase))
            return false;

        if (string.IsNullOrWhiteSpace(uri.Host))
            return false;

        return !IsBlockedHost(uri.Host);
    }

    public static bool IsBlockedHost(string host)
    {
        var normalized = host.Trim().Trim('[', ']').ToLowerInvariant();

        if (normalized == "localhost" || normalized.EndsWith(".localhost", StringComparison.Ordinal))
            return true;

        if (IPAddress.TryParse(normalized, out var ip))
            return IsBlockedIpAddress(ip);

        return false;
    }

    public static bool IsBlockedIpAddress(IPAddress ip)
    {
        if (ip.IsIPv4MappedToIPv6)
            ip = ip.MapToIPv4();

        if (IPAddress.IsLoopback(ip) || ip.Equals(IPAddress.Any) || ip.Equals(IPAddress.IPv6Any))
            return true;

        if (ip.AddressFamily == AddressFamily.InterNetwork)
        {
            var bytes = ip.GetAddressBytes();
            // 127.0.0.0/8 (loopback)
            if (bytes[0] == 127) return true;
            // 10.0.0.0/8 (private)
            if (bytes[0] == 10) return true;
            // 172.16.0.0/12 (private)
            if (bytes[0] == 172 && bytes[1] >= 16 && bytes[1] <= 31) return true;
            // 192.168.0.0/16 (private)
            if (bytes[0] == 192 && bytes[1] == 168) return true;
            // 169.254.0.0/16 (link-local)
            if (bytes[0] == 169 && bytes[1] == 254) return true;
            // 0.0.0.0/8
            if (bytes[0] == 0) return true;
        }
        else if (ip.AddressFamily == AddressFamily.InterNetworkV6)
        {
            if (ip.IsIPv6LinkLocal || ip.IsIPv6SiteLocal || ip.IsIPv6Multicast)
                return true;

            var bytes = ip.GetAddressBytes();
            // fc00::/7 (Unique local address)
            if ((bytes[0] & 0xFE) == 0xFC)
                return true;
        }

        return false;
    }
}
