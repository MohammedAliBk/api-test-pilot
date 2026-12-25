using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Encodings.Web;
using System.Text.Json.Serialization;
using APITestPilot.Application.Interfaces;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace APITestPilot.Infrastructure.Services;

public sealed class MailtrapSettings
{
    public const string SectionName = "Mailtrap";

    public string ApiUrl { get; set; } = "https://send.api.mailtrap.io/api/send";
    public string ApiToken { get; set; } = string.Empty;
    public string FromEmail { get; set; } = "support@apiautomation.io";
    public string FromName { get; set; } = "API Test Pilot";
}

public sealed class MailtrapEmailService : IEmailService
{
    private readonly HttpClient _httpClient;
    private readonly MailtrapSettings _settings;
    private readonly ILogger<MailtrapEmailService> _logger;

    public MailtrapEmailService(
        HttpClient httpClient,
        IOptions<MailtrapSettings> settings,
        ILogger<MailtrapEmailService> logger)
    {
        _httpClient = httpClient;
        _settings = settings.Value;
        _logger = logger;
    }

    public Task SendOtpEmailAsync(string toEmail, string displayName, string otpCode, CancellationToken cancellationToken = default)
    {
        var html = BuildOtpEmailHtml(
            displayName: displayName,
            otpCode: otpCode,
            headerSubtitle: "Email Verification",
            introText: "Thanks for signing up for <strong>API Test Pilot</strong>! Use the 6-digit verification code below to activate your account:",
            expiryMinutes: 10,
            footerNote: "If you didn't create an account, you can safely ignore this email.");

        var text = $"Hi {displayName}, your API Test Pilot verification code is {otpCode}. It expires in 10 minutes.";

        return SendAsync(
            toEmail: toEmail,
            toName: displayName,
            subject: "Your API Test Pilot Verification Code",
            html: html,
            text: text,
            category: "OTP Verification",
            cancellationToken: cancellationToken);
    }

    public Task SendPasswordResetOtpEmailAsync(string toEmail, string displayName, string otpCode, CancellationToken cancellationToken = default)
    {
        var html = BuildOtpEmailHtml(
            displayName: displayName,
            otpCode: otpCode,
            headerSubtitle: "Password Reset",
            introText: "We received a request to reset your <strong>API Test Pilot</strong> password. Enter the 6-digit code below to set a new password:",
            expiryMinutes: 5,
            footerNote: "If you didn't request a password reset, you can safely ignore this email.");

        var text = $"Hi {displayName}, your API Test Pilot password reset code is {otpCode}. It expires in 5 minutes.";

        return SendAsync(
            toEmail: toEmail,
            toName: displayName,
            subject: "Reset Your API Test Pilot Password",
            html: html,
            text: text,
            category: "Password Reset",
            cancellationToken: cancellationToken);
    }

    private static string BuildOtpEmailHtml(
        string displayName,
        string otpCode,
        string headerSubtitle,
        string introText,
        int expiryMinutes,
        string footerNote)
    {
        var safeName = HtmlEncoder.Default.Encode(displayName);
        var safeOtp = HtmlEncoder.Default.Encode(otpCode);

        return $"""
            <!DOCTYPE html>
            <html lang="en">
            <head>
              <meta charset="UTF-8" />
              <meta name="viewport" content="width=device-width, initial-scale=1.0" />
              <title>{headerSubtitle}</title>
            </head>
            <body style="margin:0;padding:0;background-color:#f4f6f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1f2937;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
                <tr>
                  <td align="center">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 16px rgba(15,23,42,0.08);">
                      <tr>
                        <td style="background:linear-gradient(135deg,#2563eb,#4f46e5);padding:28px 32px;text-align:center;">
                          <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:700;letter-spacing:-0.3px;">API Test Pilot</h1>
                          <p style="margin:6px 0 0;color:#dbeafe;font-size:13px;">{headerSubtitle}</p>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:32px;">
                          <p style="margin:0 0 16px;font-size:16px;line-height:1.5;">Hi <strong>{safeName}</strong>,</p>
                          <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#4b5563;">
                            {introText}
                          </p>
                          <div style="margin:0 0 24px;padding:18px 24px;background-color:#f8fafc;border:1px dashed #cbd5e1;border-radius:10px;text-align:center;">
                            <span style="font-size:32px;font-weight:800;letter-spacing:10px;color:#1e293b;font-family:'Courier New',Courier,monospace;">{safeOtp}</span>
                          </div>
                          <p style="margin:0 0 8px;font-size:13px;line-height:1.5;color:#6b7280;">
                            This code expires in <strong>{expiryMinutes} minutes</strong>.
                          </p>
                          <p style="margin:0;font-size:13px;line-height:1.5;color:#6b7280;">
                            {footerNote}
                          </p>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:18px 32px;background-color:#f9fafb;border-top:1px solid #e5e7eb;text-align:center;">
                          <p style="margin:0;font-size:12px;color:#9ca3af;">&copy; {DateTime.UtcNow.Year} API Test Pilot &middot; apiautomation.io</p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </body>
            </html>
            """;
    }

    public async Task SendWelcomeEmailAsync(string toEmail, string displayName, CancellationToken cancellationToken = default)
    {
        var safeName = HtmlEncoder.Default.Encode(displayName);

        var html = $"""
            <!DOCTYPE html>
            <html lang="en">
            <head>
              <meta charset="UTF-8" />
              <meta name="viewport" content="width=device-width, initial-scale=1.0" />
              <title>Welcome to API Test Pilot</title>
            </head>
            <body style="margin:0;padding:0;background-color:#f4f6f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1f2937;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
                <tr>
                  <td align="center">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 16px rgba(15,23,42,0.08);">
                      <tr>
                        <td style="background:linear-gradient(135deg,#2563eb,#4f46e5);padding:28px 32px;text-align:center;">
                          <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:700;letter-spacing:-0.3px;">Welcome to API Test Pilot</h1>
                          <p style="margin:6px 0 0;color:#dbeafe;font-size:13px;">AI-Assisted API Testing &amp; Automation</p>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:32px;">
                          <p style="margin:0 0 16px;font-size:16px;line-height:1.5;">Hi <strong>{safeName}</strong>,</p>
                          <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#4b5563;">
                            Your account is verified and ready to go! You can now import OpenAPI specifications, generate intelligent test suites, and run automated assertions with full forensic reporting.
                          </p>
                          <div style="margin:24px 0;padding:16px 20px;background-color:#eff6ff;border-left:4px solid #2563eb;border-radius:6px;">
                            <p style="margin:0;font-size:14px;line-height:1.5;color:#1e40af;">
                              <strong>Next step:</strong> Create your first project and upload your OpenAPI / Swagger spec to get started.
                            </p>
                          </div>
                          <p style="margin:0;font-size:14px;line-height:1.6;color:#6b7280;">
                            Happy testing,<br />
                            <strong>The API Test Pilot Team</strong>
                          </p>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:18px 32px;background-color:#f9fafb;border-top:1px solid #e5e7eb;text-align:center;">
                          <p style="margin:0;font-size:12px;color:#9ca3af;">&copy; {DateTime.UtcNow.Year} API Test Pilot &middot; apiautomation.io</p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </body>
            </html>
            """;

        var text = $"Hi {displayName}, welcome to API Test Pilot! Your account is verified and ready to use.";

        await SendAsync(
            toEmail: toEmail,
            toName: displayName,
            subject: "Welcome to API Test Pilot!",
            html: html,
            text: text,
            category: "Welcome",
            cancellationToken: cancellationToken);
    }

    private async Task SendAsync(
        string toEmail,
        string toName,
        string subject,
        string html,
        string text,
        string category,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(_settings.ApiToken))
        {
            throw new InvalidOperationException("Mailtrap:ApiToken is not configured.");
        }

        using var request = new HttpRequestMessage(HttpMethod.Post, _settings.ApiUrl);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _settings.ApiToken);
        request.Content = JsonContent.Create(new MailtrapSendRequest(
            From: new MailtrapAddress(_settings.FromEmail, _settings.FromName),
            To: [new MailtrapAddress(toEmail, toName)],
            Subject: subject,
            Html: html,
            Text: text,
            Category: category));

        using var response = await _httpClient.SendAsync(request, cancellationToken);
        if (!response.IsSuccessStatusCode)
        {
            var body = await response.Content.ReadAsStringAsync(cancellationToken);
            _logger.LogError("Mailtrap send failed with status {StatusCode}: {Body}", (int)response.StatusCode, body);
            throw new HttpRequestException($"Mailtrap email delivery failed with status {(int)response.StatusCode}.");
        }
    }

    private sealed record MailtrapSendRequest(
        [property: JsonPropertyName("from")] MailtrapAddress From,
        [property: JsonPropertyName("to")] IReadOnlyList<MailtrapAddress> To,
        [property: JsonPropertyName("subject")] string Subject,
        [property: JsonPropertyName("html")] string Html,
        [property: JsonPropertyName("text")] string Text,
        [property: JsonPropertyName("category")] string Category
    );

    private sealed record MailtrapAddress(
        [property: JsonPropertyName("email")] string Email,
        [property: JsonPropertyName("name")] string? Name = null
    );
}
