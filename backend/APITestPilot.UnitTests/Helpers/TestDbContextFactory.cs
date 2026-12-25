using APITestPilot.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace APITestPilot.UnitTests.Helpers;

public static class TestDbContextFactory
{
    public static APITestPilotDbContext CreateInMemory(string? dbName = null)
    {
        var options = new DbContextOptionsBuilder<APITestPilotDbContext>()
            .UseInMemoryDatabase(dbName ?? Guid.NewGuid().ToString("N"))
            .Options;

        return new APITestPilotDbContext(options);
    }
}
