using System.Net;
using System.Text;
using APITestPilot.Application.Validators;
using APITestPilot.Infrastructure.Services;
using Moq;

namespace APITestPilot.UnitTests.Specs;

public class SpecDownloaderTests
{
    private sealed class StubHttpMessageHandler(Func<HttpRequestMessage, HttpResponseMessage> handler)
        : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
            => Task.FromResult(handler(request));
    }

    private static SpecDownloader CreateDownloader(Func<HttpRequestMessage, HttpResponseMessage> handler)
    {
        var client = new HttpClient(new StubHttpMessageHandler(handler));
        var factory = new Mock<IHttpClientFactory>();
        factory.Setup(f => f.CreateClient(SpecDownloader.HttpClientName)).Returns(client);
        return new SpecDownloader(factory.Object);
    }

    [Fact]
    public async Task DownloadAsync_ValidPublicResponse_ReturnsStreamContent()
    {
        const string body = "{\"openapi\":\"3.0.1\"}";
        var downloader = CreateDownloader(_ => new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent(body, Encoding.UTF8, "application/json")
        });

        await using var stream = await downloader.DownloadAsync("https://example.com/swagger.json");
        using var reader = new StreamReader(stream);
        var content = await reader.ReadToEndAsync();

        Assert.Equal(body, content);
    }

    [Fact]
    public async Task DownloadAsync_NonSuccessStatusCode_ThrowsArgumentException()
    {
        var downloader = CreateDownloader(_ => new HttpResponseMessage(HttpStatusCode.NotFound));

        await Assert.ThrowsAsync<ArgumentException>(() =>
            downloader.DownloadAsync("https://example.com/missing.json"));
    }

    [Fact]
    public async Task DownloadAsync_ContentLengthExceedsLimit_ThrowsArgumentException()
    {
        var downloader = CreateDownloader(_ =>
        {
            var msg = new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new ByteArrayContent(new byte[16])
            };
            msg.Content.Headers.ContentLength = IngestApiSpecValidator.MaxFileSizeBytes + 1;
            return msg;
        });

        await Assert.ThrowsAsync<ArgumentException>(() =>
            downloader.DownloadAsync("https://example.com/huge.json"));
    }

    [Fact]
    public async Task DownloadAsync_BodyExceeds5MbWithoutContentLength_ThrowsArgumentException()
    {
        var oversizedBytes = new byte[IngestApiSpecValidator.MaxFileSizeBytes + 1024];
        var downloader = CreateDownloader(_ => new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StreamContent(new MemoryStream(oversizedBytes))
        });

        await Assert.ThrowsAsync<ArgumentException>(() =>
            downloader.DownloadAsync("https://example.com/streamed-huge.json"));
    }

    [Fact]
    public async Task DownloadAsync_LoopbackIp_ThrowsArgumentException()
    {
        var downloader = CreateDownloader(_ => new HttpResponseMessage(HttpStatusCode.OK));

        await Assert.ThrowsAsync<ArgumentException>(() =>
            downloader.DownloadAsync("https://127.0.0.1/swagger.json"));
    }
}
