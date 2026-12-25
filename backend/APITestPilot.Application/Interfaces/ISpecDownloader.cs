namespace APITestPilot.Application.Interfaces;

public interface ISpecDownloader
{
    Task<Stream> DownloadAsync(string url, CancellationToken cancellationToken = default);
}
