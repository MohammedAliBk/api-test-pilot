using System.Text;
using APITestPilot.Infrastructure.Services;

namespace APITestPilot.UnitTests.Specs;

public class OpenApiParserServiceTests
{
    private readonly OpenApiParserService _parser = new();

    private static MemoryStream ToStream(string content) =>
        new(Encoding.UTF8.GetBytes(content));

    [Fact]
    public async Task ParseAsync_ValidOpenApi30Json_ExtractsAllFields()
    {
        const string json = """
        {
          "openapi": "3.0.1",
          "info": {
            "title": "Orders API",
            "version": "1.2.0"
          },
          "servers": [
            { "url": "https://api.orders.example.com/v1" }
          ],
          "security": [
            { "BearerAuth": [] }
          ],
          "paths": {
            "/orders": {
              "get": {
                "operationId": "listOrders",
                "summary": "List all orders",
                "tags": ["Orders"],
                "responses": { "200": { "description": "OK" } }
              },
              "post": {
                "operationId": "createOrder",
                "summary": "Create an order",
                "tags": ["Orders"],
                "security": [{}],
                "responses": { "201": { "description": "Created" } }
              }
            }
          },
          "components": {
            "securitySchemes": {
              "BearerAuth": {
                "type": "http",
                "scheme": "bearer"
              },
              "ApiKeyAuth": {
                "type": "apiKey",
                "in": "header",
                "name": "X-API-Key"
              }
            }
          }
        }
        """;

        await using var stream = ToStream(json);
        var result = await _parser.ParseAsync(stream);

        Assert.True(result.IsSuccess);
        Assert.NotNull(result.Spec);
        Assert.Equal("Orders API", result.Spec!.Title);
        Assert.Equal("1.2.0", result.Spec.ApiVersion);
        Assert.Equal("OpenApi3_0", result.Spec.OpenApiSpecVersion);
        Assert.Equal("https://api.orders.example.com/v1", result.Spec.BaseUrl);
        Assert.Equal(2, result.Spec.EndpointsCount);
        Assert.Contains("\"/orders\"", result.Spec.NormalizedSpecJson);

        var getOp = Assert.Single(result.Spec.EndpointsSummary, e => e.Method == "GET");
        Assert.Equal("/orders", getOp.Path);
        Assert.Equal("listOrders", getOp.OperationId);
        Assert.True(getOp.RequiresAuth);
        Assert.Equal(["Orders"], getOp.Tags);

        var postOp = Assert.Single(result.Spec.EndpointsSummary, e => e.Method == "POST");
        Assert.False(postOp.RequiresAuth); // overridden by security: [{}]

        Assert.Equal(2, result.Spec.SecuritySchemes.Count);
        var bearer = Assert.Single(result.Spec.SecuritySchemes, s => s.Key == "BearerAuth");
        Assert.Equal("Http", bearer.Type);
        Assert.Equal("bearer", bearer.Scheme);

        var apiKey = Assert.Single(result.Spec.SecuritySchemes, s => s.Key == "ApiKeyAuth");
        Assert.Equal("ApiKey", apiKey.Type);
        Assert.Equal("header", apiKey.In);
        Assert.Equal("X-API-Key", apiKey.ParameterName);
    }

    [Fact]
    public async Task ParseAsync_ValidYamlSpec_NormalizesToJson()
    {
        const string yaml = """
        openapi: 3.1.0
        info:
          title: Users YAML API
          version: 2.0.0
        paths:
          /users:
            get:
              summary: Get users
              responses:
                '200':
                  description: Success
        """;

        await using var stream = ToStream(yaml);
        var result = await _parser.ParseAsync(stream);

        Assert.True(result.IsSuccess);
        Assert.NotNull(result.Spec);
        Assert.Equal("Users YAML API", result.Spec!.Title);
        Assert.Equal("OpenApi3_1", result.Spec.OpenApiSpecVersion);
        Assert.Null(result.Spec.BaseUrl);
        Assert.Equal(1, result.Spec.EndpointsCount);
        Assert.StartsWith("{", result.Spec.NormalizedSpecJson.TrimStart());
    }

    [Fact]
    public async Task ParseAsync_Swagger20_NormalizesToOpenApi30Json()
    {
        const string swagger20 = """
        {
          "swagger": "2.0",
          "info": { "title": "Legacy Petstore", "version": "1.0.0" },
          "host": "petstore.example.com",
          "basePath": "/v2",
          "schemes": ["https"],
          "paths": {
            "/pets": {
              "get": {
                "responses": { "200": { "description": "OK" } }
              }
            }
          }
        }
        """;

        await using var stream = ToStream(swagger20);
        var result = await _parser.ParseAsync(stream);

        Assert.True(result.IsSuccess);
        Assert.NotNull(result.Spec);
        Assert.Equal("OpenApi2_0", result.Spec!.OpenApiSpecVersion);
        Assert.Contains("\"openapi\": \"3.0", result.Spec.NormalizedSpecJson);
    }

    [Fact]
    public async Task ParseAsync_MissingTitle_UsesFallbackTitle()
    {
        const string json = """
        {
          "openapi": "3.0.1",
          "info": { "title": "", "version": "1.0.0" },
          "paths": {
            "/ping": {
              "get": { "responses": { "200": { "description": "OK" } } }
            }
          }
        }
        """;

        await using var stream = ToStream(json);
        var result = await _parser.ParseAsync(stream, fallbackTitle: "my-spec");

        Assert.True(result.IsSuccess);
        Assert.Equal("my-spec", result.Spec!.Title);
    }

    [Fact]
    public async Task ParseAsync_EmptyPaths_ReturnsFailure()
    {
        const string json = """
        {
          "openapi": "3.0.1",
          "info": { "title": "Empty API", "version": "1.0.0" },
          "paths": {}
        }
        """;

        await using var stream = ToStream(json);
        var result = await _parser.ParseAsync(stream);

        Assert.False(result.IsSuccess);
        Assert.Null(result.Spec);
        Assert.NotEmpty(result.Errors);
    }

    [Fact]
    public async Task ParseAsync_InvalidDocument_ReturnsValidationErrors()
    {
        const string invalid = "{ invalid json";

        await using var stream = ToStream(invalid);
        var result = await _parser.ParseAsync(stream);

        Assert.False(result.IsSuccess);
        Assert.Null(result.Spec);
        Assert.NotEmpty(result.Errors);
    }
}
