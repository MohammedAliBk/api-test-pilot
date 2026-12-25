using System.Net;
using APITestPilot.Application.Interfaces;
using APITestPilot.Application.Validators;

namespace APITestPilot.Infrastructure.Services;

public sealed class SpecDownloader : ISpecDownloader
{
    public const string HttpClientName = "OpenApiSpecDownloader";

    private readonly IHttpClientFactory _httpClientFactory;

    public SpecDownloader(IHttpClientFactory httpClientFactory)
    {
        _httpClientFactory = httpClientFactory;
    }

    public async Task<Stream> DownloadAsync(string url, CancellationToken cancellationToken = default)
    {
        var uri = new Uri(url.Trim(), UriKind.Absolute);

        // Additional SSRF check against resolved DNS addresses
        var addresses = await Dns.GetHostAddressesAsync(uri.DnsSafeHost, cancellationToken);
        if (addresses.Length == 0 || addresses.Any(IngestApiSpecValidator.IsBlockedIpAddress))
        {
            throw new ArgumentException("The target URL resolves to a blocked or unreachable IP address.");
        }

        var client = _httpClientFactory.CreateClient(HttpClientName);
        using var response = await client.GetAsync(uri, HttpCompletionOption.ResponseHeadersRead, cancellationToken);
        if (!response.IsSuccessStatusCode)
        {
            throw new ArgumentException($"Failed to download OpenAPI specification from URL. Remote server returned {(int)response.StatusCode} {response.ReasonPhrase}.");
        }

        var contentLength = response.Content.Headers.ContentLength;
        if (contentLength > IngestApiSpecValidator.MaxFileSizeBytes)
        {
            throw new ArgumentException($"Remote specification exceeds the maximum allowed size of {IngestApiSpecValidator.MaxFileSizeBytes / (1024 * 1024)} MB.");
        }

        await using var responseStream = await response.Content.ReadAsStreamAsync(cancellationToken);
        var memoryStream = new MemoryStream();
        var buffer = new byte[81920];
        long totalRead = 0;
        int bytesRead;

        while ((bytesRead = await responseStream.ReadAsync(buffer, cancellationToken)) > 0)
        {
            totalRead += bytesRead;
            if (totalRead > IngestApiSpecValidator.MaxFileSizeBytes)
            {
                await memoryStream.DisposeAsync();
                throw new ArgumentException($"Remote specification exceeds the maximum allowed size of {IngestApiSpecValidator.MaxFileSizeBytes / (1024 * 1024)} MB.");
            }
            await memoryStream.WriteAsync(buffer.AsMemory(0, bytesRead), cancellationToken);
        }

        memoryStream.Position = 0;
        return memoryStream;
    }
}
