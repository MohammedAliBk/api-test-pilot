using System.Security.Claims;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace APITestPilot.RateLimiting;

public static class ApiRateLimitingPolicies
{
    public const string ApiGeneral = "api-general";
    public const string TestExecution = "test-execution";
    public const string StrictQuota = "strict-quota";
}

public sealed class ApiRateLimitingOptions
{
    public const string SectionName = "RateLimiting";

    public TokenBucketPolicyOptions ApiGeneral { get; set; } = new();
    public ConcurrencyPolicyOptions TestExecution { get; set; } = new();
    public StrictQuotaPolicyOptions StrictQuota { get; set; } = new();
}

public sealed class TokenBucketPolicyOptions
{
    public int TokenLimit { get; set; } = 60;
    public int TokensPerPeriod { get; set; } = 20;
    public int ReplenishmentPeriodSeconds { get; set; } = 1;
    public int QueueLimit { get; set; }
}

public sealed class ConcurrencyPolicyOptions
{
    public int PermitLimit { get; set; } = 1;
    public int QueueLimit { get; set; }
}

public sealed class StrictQuotaPolicyOptions
{
    public int PermitLimitPerHour { get; set; } = 20;
    public int PermitLimitPerDay { get; set; } = 100;
    public int GlobalPermitLimitPerHour { get; set; } = 140;
    public int GlobalPermitLimitPerDay { get; set; } = 140;
    public int QueueLimit { get; set; }
}

public static class ApiRateLimitingServiceCollectionExtensions
{
    public static IServiceCollection AddApiRateLimiting(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var rateLimitOptions = configuration
            .GetSection(ApiRateLimitingOptions.SectionName)
            .Get<ApiRateLimitingOptions>() ?? new ApiRateLimitingOptions();

        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.OnRejected = static (context, _) =>
            {
                if (context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter))
                {
                    context.HttpContext.Response.Headers.RetryAfter =
                        ((int)Math.Ceiling(retryAfter.TotalSeconds)).ToString();
                }

                context.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
                return ValueTask.CompletedTask;
            };

            options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
            {
                if (!IsStrictQuotaEndpoint(context))
                {
                    return RateLimitPartition.GetNoLimiter("unlimited");
                }

                return RateLimitPartition.Get(
                    "strict-quota-global",
                    _ => CreateFixedWindowChain(
                        rateLimitOptions.StrictQuota.GlobalPermitLimitPerHour,
                        rateLimitOptions.StrictQuota.GlobalPermitLimitPerDay,
                        rateLimitOptions.StrictQuota.QueueLimit));
            });

            options.AddPolicy(ApiRateLimitingPolicies.ApiGeneral, context =>
                RateLimitPartition.GetTokenBucketLimiter(
                    GetPartitionKey(context),
                    _ => new TokenBucketRateLimiterOptions
                    {
                        TokenLimit = rateLimitOptions.ApiGeneral.TokenLimit,
                        TokensPerPeriod = rateLimitOptions.ApiGeneral.TokensPerPeriod,
                        ReplenishmentPeriod = TimeSpan.FromSeconds(
                            rateLimitOptions.ApiGeneral.ReplenishmentPeriodSeconds),
                        AutoReplenishment = true,
                        QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                        QueueLimit = rateLimitOptions.ApiGeneral.QueueLimit
                    }));

            options.AddPolicy(ApiRateLimitingPolicies.TestExecution, context =>
                RateLimitPartition.GetConcurrencyLimiter(
                    GetPartitionKey(context),
                    _ => new ConcurrencyLimiterOptions
                    {
                        PermitLimit = rateLimitOptions.TestExecution.PermitLimit,
                        QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                        QueueLimit = rateLimitOptions.TestExecution.QueueLimit
                    }));

            options.AddPolicy(ApiRateLimitingPolicies.StrictQuota, context =>
                RateLimitPartition.Get(
                    GetPartitionKey(context),
                    _ => CreateFixedWindowChain(
                        rateLimitOptions.StrictQuota.PermitLimitPerHour,
                        rateLimitOptions.StrictQuota.PermitLimitPerDay,
                        rateLimitOptions.StrictQuota.QueueLimit)));
        });

        return services;
    }

    private static RateLimiter CreateFixedWindowChain(
        int permitLimitPerHour,
        int permitLimitPerDay,
        int queueLimit)
    {
        return RateLimiter.CreateChained(
            new FixedWindowRateLimiter(new FixedWindowRateLimiterOptions
            {
                PermitLimit = permitLimitPerHour,
                Window = TimeSpan.FromHours(1),
                AutoReplenishment = false,
                QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                QueueLimit = queueLimit
            }),
            new FixedWindowRateLimiter(new FixedWindowRateLimiterOptions
            {
                PermitLimit = permitLimitPerDay,
                Window = TimeSpan.FromDays(1),
                AutoReplenishment = false,
                QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                QueueLimit = queueLimit
            }));
    }

    private static bool IsStrictQuotaEndpoint(HttpContext context)
    {
        return context.GetEndpoint()?.Metadata
            .GetMetadata<EnableRateLimitingAttribute>()?.PolicyName == ApiRateLimitingPolicies.StrictQuota;
    }

    private static string GetPartitionKey(HttpContext context)
    {
        var userKey = context.User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? context.User.Identity?.Name
            ?? context.User.FindFirstValue(ClaimTypes.Email)
            ?? context.User.FindFirstValue("name");

        return userKey is null
            ? $"ip:{context.Connection.RemoteIpAddress?.ToString() ?? "unknown"}"
            : $"user:{userKey}";
    }
}
