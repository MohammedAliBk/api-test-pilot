# API Test Pilot — Backend System Design & Documentation

**Document Version:** 1.0  
**Project Type:** University Graduation Project — System Architecture & Engineering Specification  
**System Name:** API Test Pilot (Backend Service)  
**Target Runtime:** .NET 10.0 (`net10.0` / C# 14)  
**Database Engine:** Microsoft SQL Server 2022+  

---

## Table of Contents

1. [System Overview & Architecture](#1-system-overview--architecture)
   - [1.1 Executive Summary](#11-executive-summary)
   - [1.2 Technology Stack](#12-technology-stack)
   - [1.3 Architectural Pattern: Clean Architecture & CQRS](#13-architectural-pattern-clean-architecture--cqrs)
   - [1.4 System Architecture Diagram](#14-system-architecture-diagram)
2. [Database Design](#2-database-design)
   - [2.1 Entity-Relationship Diagram (ERD)](#21-entity-relationship-diagram-erd)
   - [2.2 Data Dictionary](#22-data-dictionary)
3. [API Endpoints Specification](#3-api-endpoints-specification)
   - [3.1 Authentication Module (`/api/auth`)](#31-authentication-module-apiauth)
   - [3.2 Projects Module (`/api/projects`)](#32-projects-module-apiprojects)
   - [3.3 API Specifications & Endpoints Module](#33-api-specifications--endpoints-module)
   - [3.4 Environments & Variables Module](#34-environments--variables-module)
   - [3.5 Test Suites, Test Cases & AI Generation Module](#35-test-suites-test-cases--ai-generation-module)
   - [3.6 Test Runs & Execution Results Module](#36-test-runs--execution-results-module)
4. [Core Workflows & Security](#4-core-workflows--security)
   - [4.1 Critical Workflow Sequence Diagrams](#41-critical-workflow-sequence-diagrams)
   - [4.2 Security & Validation Strategy](#42-security--validation-strategy)
5. [Implementation Roadmap & Current Status](#5-implementation-roadmap--current-status)

---

## 1. System Overview & Architecture

### 1.1 Executive Summary

**API Test Pilot** is an AI-assisted automated API testing platform designed for backend developers, startups, and small engineering teams that require reliable, continuous API verification without the financial overhead of hiring dedicated Quality Assurance (QA) engineers. By automating specification analysis, test case authoring, and resilient execution, the platform significantly reduces manual testing effort, development cycle time, and operational cost.

The **Backend Service** acts as the central orchestration, persistence, and execution engine of the platform. Its core responsibilities include:

* **Identity & Access Management:** Providing local email/password authentication and federated Google Sign-In via Firebase Authentication, issuing stateless JWT access tokens alongside stateful refresh tokens.
* **OpenAPI Specification Ingestion:** Accepting OpenAPI/Swagger specifications (via JSON payload upload or remote URL), computing content hashes for version deduplication, and decomposing specifications into structured endpoints, parameters, and response schemas.
* **AI-Assisted Test Generation:** Delegating parsed API specifications to an external **FastAPI + Google Gemini** microservice to automatically synthesize functional, validation, negative, boundary, schema, and security test cases.
* **Resilient Background Execution:** Scheduling and executing test suites asynchronously via **Hangfire**, supporting environment variable substitution, dynamic response-value extraction chaining between sequential test cases, configurable timeouts, transient fault retries, and live progress tracking for the frontend client.

---

### 1.2 Technology Stack

| Layer / Concern | Technology / Package | Version | Purpose |
|---|---|---|---|
| **Framework & Runtime** | ASP.NET Core / .NET | `net10.0` (C# 14) | Cross-platform high-performance Web API host |
| **Database** | Microsoft SQL Server | 2022+ | Relational persistence for all 17 domain entities |
| **ORM & Migrations** | Entity Framework Core (`SqlServer`, `Design`) | `10.0.13` / `10.0.14` | Code-first schema mapping, Fluent API constraints, and migrations |
| **CQRS & Mediation** | MediatR | `14.3.0` | Decouples controllers from business logic via Commands and Queries |
| **Input Validation** | FluentValidation | `12.2.0` | Declarative DTO and command validation rules |
| **Authentication (JWT)** | `Microsoft.AspNetCore.Authentication.JwtBearer` | `10.0.14` | Stateless HMAC-SHA256 bearer token validation |
| **OAuth / Federated Auth** | `FirebaseAdmin` | `3.7.0` | Server-side verification of Google Firebase ID tokens |
| **Password Hashing** | `BCrypt.Net-Next` | `4.2.0` | Adaptive salted password hashing |
| **AI Microservice** | Python FastAPI + Google Gemini *(Planned)* | External Service | Analyzes OpenAPI specs and generates structured test cases |
| **Background Jobs** | Hangfire *(Planned)* | .NET Background Server | Asynchronous, scheduled, and resilient test run execution |
| **API Documentation** | Swashbuckle Swagger UI & Scalar OpenAPI | `10.3.1` / `2.18.2` | Interactive OpenAPI 3.x documentation and testing UI |
| **Containerization** | Docker (Multi-stage build) | `sdk:10.0` / `aspnet:10.0` | Reproducible cloud/container deployment |

---

### 1.3 Architectural Pattern: Clean Architecture & CQRS

The backend is structured according to **Clean Architecture** principles combined with **Command Query Responsibility Segregation (CQRS)**, enforced at the assembly level across four distinct .NET projects:

```text
backend/
├── APITestPilot/                  # Presentation Layer (Web API Host)
│   ├── Controllers/               # HTTP endpoints (thin, delegates to MediatR ISender)
│   ├── Program.cs                 # DI composition, Middleware pipeline, Swagger/Scalar, Auto-Migration
│   └── appsettings.json           # Configuration bindings (SQL Server, JWT, Firebase)
├── APITestPilot.Application/      # Application Layer (Use Cases & Contracts)
│   ├── Features/                  # Vertical slices grouped by domain feature (Commands, Queries, DTOs)
│   ├── Interfaces/                # Abstractions (IAPITestPilotDbContext, IJwtTokenGenerator, etc.)
│   └── Validators/                # FluentValidation rule sets
├── APITestPilot.Domain/           # Domain Layer (Enterprise Core — Zero External Dependencies)
│   ├── Entities/                  # 17 POCO domain entities with navigation properties
│   └── Enums/                     # 10 strongly typed domain enumerations
└── APITestPilot.Infrastructure/   # Infrastructure Layer (External Concerns)
    ├── Identity/                  # JwtTokenGenerator, PasswordHasher (BCrypt), FirebaseAuthService
    └── Persistence/               # APITestPilotDbContext, EntityConfigurations, EF Core Migrations
```

**Dependency Rule:** `Domain` has zero dependencies. `Application` depends only on `Domain`. `Infrastructure` implements `Application` interfaces and depends on `Application` and `Domain`. `APITestPilot` (Presentation) wires all layers together at startup via Dependency Injection.

---

### 1.4 System Architecture Diagram

```mermaid
flowchart TB
    Client["Frontend Web Application (SPA)"]
    TargetAPI["Target API Under Test"]
    Firebase["Google Firebase Auth"]
    GeminiAI["FastAPI AI Microservice (Google Gemini)"]

    subgraph Backend["API Test Pilot Backend (.NET 10 Web API)"]
        direction TB
        API["Presentation Layer (Controllers, JWT Middleware, Swagger/Scalar)"]
        App["Application Layer (MediatR CQRS, FluentValidation, Interfaces)"]
        Domain["Domain Layer (17 Entities & 10 Enums)"]
        Infra["Infrastructure Layer (EF Core, BCrypt, JWT, FirebaseAdmin)"]
        Worker["Hangfire Background Worker & Resilient HTTP Runner (Planned)"]

        API --> App
        App --> Domain
        Infra --> App
        Infra --> Domain
        Worker --> App
    end

    SQL[("Microsoft SQL Server (17 Tables + Hangfire Storage)")]

    Client -->|"HTTPS REST / JSON (Bearer JWT)"| API
    Client -->|"Google Sign-In ID Token"| Firebase
    API -->|"Verify ID Token"| Firebase
    Infra -->|"EF Core / T-SQL"| SQL
    Worker -->|"Enqueue / Execute / Persist Results"| SQL
    App -->|"POST OpenAPI Spec / URL (Planned)"| GeminiAI
    Worker -->|"Resilient HTTP Requests (Retries, Timeout, Chaining)"| TargetAPI
```

---

## 2. Database Design

The persistence layer uses **Microsoft SQL Server** managed by Entity Framework Core 10. All 17 tables use `uniqueidentifier` primary keys generated via `NEWSEQUENTIALID()` to minimize B-tree index fragmentation, `datetime2(3)` UTC timestamps defaulting to `SYSUTCDATETIME()`, and explicit `CHECK` constraints for domain enumerations.

### 2.1 Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    Users ||--o{ RefreshTokens : "owns"
    Users ||--o{ Projects : "owns"
    Users ||--o{ TestSuites : "creates"
    Users ||--o{ TestRuns : "starts"

    Projects ||--o{ ApiSpecifications : "contains"
    Projects ||--o{ ApiEnvironment : "configures"
    Projects ||--o{ TestSuites : "organizes"

    ApiSpecifications ||--o{ Endpoints : "parses into"
    Endpoints ||--o{ EndpointParameters : "accepts"
    Endpoints ||--o{ EndpointResponses : "defines"
    Endpoints ||--o{ TestCases : "targeted by"

    ApiEnvironment ||--o{ EnvironmentVariables : "stores"
    ApiEnvironment ||--o{ TestRuns : "execution context"

    TestSuites ||--o{ TestCases : "contains"
    TestSuites ||--o{ TestRuns : "executes"

    TestCases ||--o| TestCaseRequests : "configures"
    TestCases ||--o{ TestAssertions : "validates via"
    TestCases ||--o{ TestCaseExtractions : "extracts"
    TestCases ||--o{ TestResults : "produces"

    TestRuns ||--o{ TestResults : "records"
    TestResults ||--o{ AssertionResults : "evaluates"
    TestAssertions ||--o{ AssertionResults : "referenced by"
```

---

### 2.2 Data Dictionary

#### 1. `Users`
Stores registered user accounts supporting both local credentials and Google Firebase OAuth.

| Column Name | Data Type | Constraints / Keys | Description |
|---|---|---|---|
| `Id` | `uniqueidentifier` | `PK`, Default `NEWSEQUENTIALID()` | Unique user identifier |
| `Email` | `nvarchar(320)` | `NOT NULL`, `UNIQUE` | Normalized user email address |
| `DisplayName` | `nvarchar(120)` | `NOT NULL` | Visible user name |
| `PasswordHash` | `nvarchar(500)` | `NULL` | BCrypt hash (null for Firebase-only users) |
| `AuthProvider` | `nvarchar(40)` | `NOT NULL`, Default `'Local'` | Authentication origin (`Local` or `Firebase`) |
| `FirebaseUid` | `nvarchar(max)` | `NULL` | External Firebase user UID |
| `CreatedAt` | `datetime2(3)` | `NOT NULL`, Default `SYSUTCDATETIME()` | Account creation UTC timestamp |
| `UpdatedAt` | `datetime2(3)` | `NULL` | Last profile update UTC timestamp |
| `IsActive` | `bit` | `NOT NULL` | Account activation flag (default `true` in domain) |
| `RowVersion` | `rowversion` | `NOT NULL` | Optimistic concurrency token |

#### 2. `RefreshTokens`
Stores hashed long-lived refresh tokens for session renewal and token rotation.

| Column Name | Data Type | Constraints / Keys | Description |
|---|---|---|---|
| `Id` | `uniqueidentifier` | `PK` | Unique refresh token record identifier |
| `UserId` | `uniqueidentifier` | `FK -> Users(Id)` (`CASCADE`), `NOT NULL` | Owner user ID |
| `TokenHash` | `nvarchar(64)` | `NOT NULL`, `UNIQUE` | SHA-256 hex digest of the raw refresh token |
| `CreatedAt` | `datetime2` | `NOT NULL` | Issuance UTC timestamp |
| `ExpiresAt` | `datetime2` | `NOT NULL` | Expiration UTC timestamp |
| `RevokedAt` | `datetime2` | `NULL` | Revocation UTC timestamp (null if active) |
| `ReplacedByTokenHash` | `nvarchar(64)` | `NULL` | Hash of replacement token upon rotation |

#### 3. `Projects`
Top-level workspace container owned by a user, grouping specifications, environments, and test suites.

| Column Name | Data Type | Constraints / Keys | Description |
|---|---|---|---|
| `Id` | `uniqueidentifier` | `PK`, Default `NEWSEQUENTIALID()` | Unique project identifier |
| `OwnerUserId` | `uniqueidentifier` | `FK -> Users(Id)` (`RESTRICT`), `NOT NULL` | Project owner user ID |
| `Name` | `nvarchar(120)` | `NOT NULL` | Project title |
| `Description` | `nvarchar(1000)` | `NULL` | Optional project summary |
| `CreatedAt` | `datetime2(3)` | `NOT NULL`, Default `SYSUTCDATETIME()` | Creation UTC timestamp |
| `UpdatedAt` | `datetime2(3)` | `NULL` | Last modification UTC timestamp |
| `IsArchived` | `bit` | `NOT NULL`, Default `0` | Soft-archive flag |
| `RowVersion` | `rowversion` | `NOT NULL` | Optimistic concurrency token |

#### 4. `ApiSpecifications`
Stores imported OpenAPI/Swagger documents with version numbering and SHA-256 content deduplication.

| Column Name | Data Type | Constraints / Keys | Description |
|---|---|---|---|
| `Id` | `uniqueidentifier` | `PK`, Default `NEWSEQUENTIALID()` | Unique specification identifier |
| `ProjectId` | `uniqueidentifier` | `FK -> Projects(Id)` (`RESTRICT`), `NOT NULL` | Parent project ID |
| `Name` | `nvarchar(160)` | `NOT NULL` | Specification display name |
| `SourceFileName` | `nvarchar(260)` | `NULL` | Original uploaded filename or source URL |
| `VersionNumber` | `int` | `NOT NULL`, `UNIQUE(ProjectId, VersionNumber)` | Incremental version per project (`1, 2, ...`) |
| `Format` | `nvarchar(20)` | `NOT NULL`, `CHECK ([Format] = 'OpenAPI')` | Specification format |
| `OpenApiVersion` | `nvarchar(20)` | `NULL` | Parsed OpenAPI version (e.g., `3.0.3`, `3.1.0`) |
| `ApiTitle` | `nvarchar(200)` | `NULL` | `info.title` from the OpenAPI document |
| `ApiVersion` | `nvarchar(80)` | `NULL` | `info.version` from the OpenAPI document |
| `SpecificationJson` | `nvarchar(max)` | `NOT NULL` | Raw normalized OpenAPI JSON payload |
| `ContentHash` | `char(64)` | `NOT NULL` | SHA-256 hash of `SpecificationJson` |
| `ImportedAt` | `datetime2(3)` | `NOT NULL`, Default `SYSUTCDATETIME()` | Import UTC timestamp |
| `IsActive` | `bit` | `NOT NULL`, Filtered `UNIQUE(ProjectId) WHERE IsActive=1` | Marks the single active spec per project |

#### 5. `Endpoints`
Represents an individual HTTP operation parsed from an `ApiSpecification`.

| Column Name | Data Type | Constraints / Keys | Description |
|---|---|---|---|
| `Id` | `uniqueidentifier` | `PK`, Default `NEWSEQUENTIALID()` | Unique endpoint identifier |
| `ApiSpecificationId` | `uniqueidentifier` | `FK -> ApiSpecifications(Id)` (`CASCADE`), `NOT NULL` | Parent specification ID |
| `Path` | `nvarchar(1000)` | `NOT NULL`, `UNIQUE(ApiSpecificationId, HttpMethod, Path)` | URL path template (e.g., `/api/users/{id}`) |
| `HttpMethod` | `varchar(10)` | `NOT NULL`, `CHECK IN ('GET','POST','PUT','PATCH','DELETE','HEAD','OPTIONS','TRACE')` | HTTP verb |
| `OperationId` | `nvarchar(250)` | `NULL`, Filtered Index | OpenAPI `operationId` |
| `Summary` | `nvarchar(500)` | `NULL` | Short endpoint summary |
| `Description` | `nvarchar(max)` | `NULL` | Detailed OpenAPI description |
| `TagsJson` | `nvarchar(max)` | `NULL` | JSON array of OpenAPI tags |
| `Deprecated` | `bit` | `NOT NULL` | Whether endpoint is marked deprecated |
| `CreatedAt` | `datetime2(3)` | `NOT NULL`, Default `SYSUTCDATETIME()` | Creation UTC timestamp |

#### 6. `EndpointParameters`
Stores path, query, header, and cookie parameters defined on an `Endpoint`.

| Column Name | Data Type | Constraints / Keys | Description |
|---|---|---|---|
| `Id` | `uniqueidentifier` | `PK`, Default `NEWSEQUENTIALID()` | Unique parameter identifier |
| `EndpointId` | `uniqueidentifier` | `FK -> Endpoints(Id)` (`CASCADE`), `NOT NULL` | Parent endpoint ID |
| `Name` | `nvarchar(200)` | `NOT NULL`, `UNIQUE(EndpointId, Name, Location)` | Parameter name |
| `Location` | `varchar(20)` | `NOT NULL`, `CHECK IN ('path','query','header','cookie')` | Parameter placement |
| `DataType` | `nvarchar(80)` | `NULL` | Primitive/schema type (e.g., `string`, `integer`) |
| `IsRequired` | `bit` | `NOT NULL` | Required flag |
| `Description` | `nvarchar(1000)` | `NULL` | Parameter documentation |
| `SchemaJson` | `nvarchar(max)` | `NULL` | JSON Schema definition |
| `ExampleJson` | `nvarchar(max)` | `NULL` | Example value JSON |
| `SortOrder` | `int` | `NOT NULL` | Display ordering index |

#### 7. `EndpointResponses`
Stores expected HTTP response definitions parsed from an `Endpoint`.

| Column Name | Data Type | Constraints / Keys | Description |
|---|---|---|---|
| `Id` | `uniqueidentifier` | `PK`, Default `NEWSEQUENTIALID()` | Unique response definition identifier |
| `EndpointId` | `uniqueidentifier` | `FK -> Endpoints(Id)` (`CASCADE`), `NOT NULL` | Parent endpoint ID |
| `StatusCode` | `int` | `NULL`, `CHECK (NULL OR BETWEEN 100 AND 599)` | Numeric HTTP status code |
| `ResponseKey` | `varchar(10)` | `NOT NULL` | OpenAPI response key (`"200"`, `"404"`, `"default"`, `"2XX"`) |
| `MediaType` | `nvarchar(150)` | `NULL` | Content media type (e.g., `application/json`) |
| `Description` | `nvarchar(1000)` | `NULL` | Response description |
| `SchemaJson` | `nvarchar(max)` | `NULL` | Expected response JSON Schema |
| `ExampleJson` | `nvarchar(max)` | `NULL` | Example response payload |

#### 8. `Environments` (`ApiEnvironment`)
Represents a target deployment environment (e.g., Development, Staging, Production) for a project.

| Column Name | Data Type | Constraints / Keys | Description |
|---|---|---|---|
| `Id` | `uniqueidentifier` | `PK`, Default `NEWSEQUENTIALID()` | Unique environment identifier |
| `ProjectId` | `uniqueidentifier` | `FK -> Projects(Id)` (`RESTRICT`), `NOT NULL` | Parent project ID |
| `Name` | `nvarchar(100)` | `NOT NULL`, `UNIQUE(ProjectId, Name)` | Environment name |
| `BaseUrl` | `nvarchar(2048)` | `NOT NULL` | Target API base URL |
| `Description` | `nvarchar(500)` | `NULL` | Optional environment notes |
| `IsDefault` | `bit` | `NOT NULL`, Filtered `UNIQUE(ProjectId) WHERE IsDefault=1` | Marks the single default environment per project |
| `CreatedAt` | `datetime2(3)` | `NOT NULL`, Default `SYSUTCDATETIME()` | Creation UTC timestamp |
| `UpdatedAt` | `datetime2(3)` | `NULL` | Last modification UTC timestamp |

#### 9. `EnvironmentVariables`
Key-value configuration variables scoped to an `ApiEnvironment`, supporting encrypted secret storage.

| Column Name | Data Type | Constraints / Keys | Description |
|---|---|---|---|
| `Id` | `uniqueidentifier` | `PK`, Default `NEWSEQUENTIALID()` | Unique variable identifier |
| `EnvironmentId` | `uniqueidentifier` | `FK -> Environments(Id)` (`CASCADE`), `NOT NULL` | Parent environment ID |
| `Name` | `nvarchar(200)` | `NOT NULL`, `UNIQUE(EnvironmentId, Name)` | Variable key (referenced as `{{Name}}`) |
| `Value` | `nvarchar(max)` | `NULL`, `CHECK` (mutually exclusive with `EncryptedValue`) | Plaintext value when `IsSecret = 0` |
| `EncryptedValue` | `varbinary(max)` | `NULL` | Encrypted bytes when `IsSecret = 1` |
| `IsSecret` | `bit` | `NOT NULL` | Secret storage discriminator |
| `UpdatedAt` | `datetime2(3)` | `NOT NULL`, Default `SYSUTCDATETIME()` | Last update UTC timestamp |

#### 10. `TestSuites`
Logical collection of ordered `TestCases` within a project.

| Column Name | Data Type | Constraints / Keys | Description |
|---|---|---|---|
| `Id` | `uniqueidentifier` | `PK`, Default `NEWSEQUENTIALID()` | Unique test suite identifier |
| `ProjectId` | `uniqueidentifier` | `FK -> Projects(Id)` (`RESTRICT`), `NOT NULL` | Parent project ID |
| `Name` | `nvarchar(160)` | `NOT NULL`, `UNIQUE(ProjectId, Name)` | Test suite name |
| `Description` | `nvarchar(1000)` | `NULL` | Suite description |
| `VariablesJson` | `nvarchar(max)` | `NULL` | Suite-level default variables JSON |
| `CreatedByUserId` | `uniqueidentifier` | `FK -> Users(Id)` (`RESTRICT`), `NOT NULL` | Author user ID |
| `CreatedAt` | `datetime2(3)` | `NOT NULL`, Default `SYSUTCDATETIME()` | Creation UTC timestamp |
| `UpdatedAt` | `datetime2(3)` | `NULL` | Last modification UTC timestamp |
| `IsArchived` | `bit` | `NOT NULL` | Soft-archive flag |

#### 11. `TestCases`
Individual executable test scenario targeting a specific `Endpoint` inside a `TestSuite`.

| Column Name | Data Type | Constraints / Keys | Description |
|---|---|---|---|
| `Id` | `uniqueidentifier` | `PK`, Default `NEWSEQUENTIALID()` | Unique test case identifier |
| `TestSuiteId` | `uniqueidentifier` | `FK -> TestSuites(Id)` (`RESTRICT`), `NOT NULL` | Parent test suite ID |
| `EndpointId` | `uniqueidentifier` | `FK -> Endpoints(Id)` (`RESTRICT`), `NOT NULL` | Target endpoint ID |
| `Name` | `nvarchar(200)` | `NOT NULL` | Test case title |
| `Description` | `nvarchar(1000)` | `NULL` | Test scenario description |
| `Category` | `varchar(30)` | `NOT NULL`, `CHECK` (`Functional`, `Validation`, `Negative`, `Boundary`, `Schema`, `Security`) | Test classification |
| `Source` | `varchar(30)` | `NOT NULL`, `CHECK` (`Generated`, `Manual`, `Imported`) | Origin of the test case |
| `Priority` | `tinyint` | `NOT NULL`, `CHECK (BETWEEN 1 AND 5)` | Execution priority (1 = highest) |
| `IsEnabled` | `bit` | `NOT NULL` | Whether included in test runs |
| `SortOrder` | `int` | `NOT NULL`, `UNIQUE(TestSuiteId, SortOrder)` | Deterministic execution order |
| `OnFailure` | `varchar(20)` | `NOT NULL`, `CHECK` (`Stop`, `Continue`) | Suite flow behavior on failure |
| `IsCleanup` | `bit` | `NOT NULL` | Marks teardown/cleanup steps |
| `CreatedAt` | `datetime2(3)` | `NOT NULL`, Default `SYSUTCDATETIME()` | Creation UTC timestamp |
| `UpdatedAt` | `datetime2(3)` | `NULL` | Last modification UTC timestamp |

#### 12. `TestCaseRequests`
One-to-one HTTP request template configuration for a `TestCase`.

| Column Name | Data Type | Constraints / Keys | Description |
|---|---|---|---|
| `Id` | `uniqueidentifier` | `PK`, Default `NEWSEQUENTIALID()` | Unique request template ID |
| `TestCaseId` | `uniqueidentifier` | `FK -> TestCases(Id)` (`CASCADE`), `UNIQUE`, `NOT NULL` | Owning test case ID |
| `PathParametersJson` | `nvarchar(max)` | `NULL` | JSON map of path parameters |
| `QueryParametersJson` | `nvarchar(max)` | `NULL` | JSON map of query parameters |
| `HeadersJson` | `nvarchar(max)` | `NULL` | JSON map of HTTP headers |
| `BodyJson` | `nvarchar(max)` | `NULL` | Request body payload (supports `{{variable}}` templates) |
| `ContentType` | `nvarchar(200)` | `NULL` | Request `Content-Type` header |
| `TimeoutMilliseconds` | `int` | `NOT NULL`, `CHECK (BETWEEN 1000 AND 300000)`, Default `30000` | Per-request timeout (1s–300s) |
| `CreatedAt` | `datetime2(3)` | `NOT NULL`, Default `SYSUTCDATETIME()` | Creation UTC timestamp |
| `UpdatedAt` | `datetime2(3)` | `NULL` | Last modification UTC timestamp |

#### 13. `TestAssertions`
Defines validation rules evaluated against the HTTP response of a `TestCase`.

| Column Name | Data Type | Constraints / Keys | Description |
|---|---|---|---|
| `Id` | `uniqueidentifier` | `PK`, Default `NEWSEQUENTIALID()` | Unique assertion ID |
| `TestCaseId` | `uniqueidentifier` | `FK -> TestCases(Id)` (`CASCADE`), `NOT NULL` | Parent test case ID |
| `AssertionType` | `varchar(40)` | `NOT NULL`, `CHECK` (`StatusCode`, `JsonPath`, `Header`, `ResponseTime`, `ContentType`, `Schema`, `BodyContains`) | Target aspect of the response |
| `Target` | `nvarchar(500)` | `NULL` | JSONPath expression or header name |
| `Operator` | `varchar(30)` | `NOT NULL`, `CHECK` (`Equal`, `NotEqual`, `Contains`, `NotContains`, `Exists`, `NotExists`, `GreaterThan`, `GreaterThanOrEqual`, `LessThan`, `LessThanOrEqual`, `MatchesRegex`, `IsValid`) | Comparison operator |
| `ExpectedValueJson` | `nvarchar(max)` | `NULL` | Expected comparison value in JSON |
| `SortOrder` | `int` | `NOT NULL` | Evaluation order |
| `ErrorMessage` | `nvarchar(500)` | `NULL` | Custom failure message |

#### 14. `TestCaseExtractions`
Defines runtime variable extractions from a `TestCase` response to chain into subsequent test cases.

| Column Name | Data Type | Constraints / Keys | Description |
|---|---|---|---|
| `Id` | `uniqueidentifier` | `PK`, Default `NEWSEQUENTIALID()` | Unique extraction rule ID |
| `TestCaseId` | `uniqueidentifier` | `FK -> TestCases(Id)` (`CASCADE`), `NOT NULL` | Parent test case ID |
| `VariableName` | `nvarchar(100)` | `NOT NULL`, `UNIQUE(TestCaseId, VariableName)` | Runtime variable key |
| `Source` | `varchar(20)` | `NOT NULL`, `CHECK` (`ResponseBody`, `ResponseHeader`) | Extraction source |
| `Path` | `nvarchar(500)` | `NOT NULL` | JSONPath or header name |
| `IsRequired` | `bit` | `NOT NULL` | Fails test if extraction yields null |

#### 15. `TestRuns`
Represents an execution instance of a `TestSuite` against an `ApiEnvironment`.

| Column Name | Data Type | Constraints / Keys | Description |
|---|---|---|---|
| `Id` | `uniqueidentifier` | `PK`, Default `NEWSEQUENTIALID()` | Unique test run ID |
| `TestSuiteId` | `uniqueidentifier` | `FK -> TestSuites(Id)` (`RESTRICT`), `NOT NULL` | Executed test suite ID |
| `EnvironmentId` | `uniqueidentifier` | `FK -> Environments(Id)` (`RESTRICT`), `NOT NULL` | Target environment ID |
| `StartedByUserId` | `uniqueidentifier` | `FK -> Users(Id)` (`RESTRICT`), `NOT NULL` | Triggering user ID |
| `Status` | `varchar(20)` | `NOT NULL`, `CHECK` (`Queued`, `Running`, `Passed`, `Failed`, `Cancelled`, `Error`) | Current execution status |
| `TriggerType` | `varchar(20)` | `NOT NULL`, `CHECK` (`Manual`, `Scheduled`, `Api`) | Invocation trigger |
| `StartedAt` | `datetime2(3)` | `NULL` | Execution start UTC timestamp |
| `CompletedAt` | `datetime2(3)` | `NULL` | Execution completion UTC timestamp |
| `TotalTests` | `int` | `NOT NULL` | Total enabled test cases |
| `PassedTests` | `int` | `NOT NULL` | Count of passed test cases |
| `FailedTests` | `int` | `NOT NULL` | Count of failed test cases |
| `SkippedTests` | `int` | `NOT NULL` | Count of skipped test cases |
| `ErrorMessage` | `nvarchar(max)` | `NULL` | Run-level error details |
| `CreatedAt` | `datetime2(3)` | `NOT NULL`, Default `SYSUTCDATETIME()` | Queueing UTC timestamp |

#### 16. `TestResults`
Captures the resolved HTTP request, actual HTTP response, and timing metrics for a single `TestCase` within a `TestRun`.

| Column Name | Data Type | Constraints / Keys | Description |
|---|---|---|---|
| `Id` | `uniqueidentifier` | `PK`, Default `NEWSEQUENTIALID()` | Unique test result ID |
| `TestRunId` | `uniqueidentifier` | `FK -> TestRuns(Id)` (`CASCADE`), `NOT NULL`, `UNIQUE(TestRunId, TestCaseId)` | Parent test run ID |
| `TestCaseId` | `uniqueidentifier` | `FK -> TestCases(Id)` (`RESTRICT`), `NOT NULL` | Executed test case ID |
| `Status` | `varchar(20)` | `NOT NULL`, `CHECK` (`Pending`, `Running`, `Passed`, `Failed`, `Skipped`, `Error`) | Case execution status |
| `RequestUrl` | `nvarchar(2048)` | `NULL` | Resolved target URL |
| `RequestMethod` | `varchar(10)` | `NULL` | HTTP method sent |
| `RequestHeadersJson` | `nvarchar(max)` | `NULL` | Resolved request headers |
| `RequestBody` | `nvarchar(max)` | `NULL` | Resolved request body |
| `ResponseStatusCode` | `int` | `NULL`, `CHECK (NULL OR BETWEEN 100 AND 599)` | Received HTTP status code |
| `ResponseHeadersJson` | `nvarchar(max)` | `NULL` | Received response headers |
| `ResponseBody` | `nvarchar(max)` | `NULL` | Received response body |
| `DurationMilliseconds` | `int` | `NULL`, `CHECK (NULL OR >= 0)` | Round-trip latency in ms |
| `StartedAt` | `datetime2(3)` | `NULL` | Step start UTC timestamp |
| `CompletedAt` | `datetime2(3)` | `NULL` | Step completion UTC timestamp |
| `ErrorMessage` | `nvarchar(max)` | `NULL` | Network/timeout/extraction error |

#### 17. `AssertionResults`
Records the pass/fail evaluation outcome for each `TestAssertion` on a `TestResult`.

| Column Name | Data Type | Constraints / Keys | Description |
|---|---|---|---|
| `Id` | `uniqueidentifier` | `PK`, Default `NEWSEQUENTIALID()` | Unique assertion result ID |
| `TestResultId` | `uniqueidentifier` | `FK -> TestResults(Id)` (`CASCADE`), `NOT NULL`, `UNIQUE(TestResultId, TestAssertionId)` | Parent test result ID |
| `TestAssertionId` | `uniqueidentifier` | `FK -> TestAssertions(Id)` (`RESTRICT`), `NOT NULL` | Evaluated assertion rule ID |
| `Status` | `varchar(10)` | `NOT NULL`, `CHECK` (`Passed`, `Failed`, `Skipped`, `Error`) | Evaluation outcome |
| `ActualValueJson` | `nvarchar(max)` | `NULL` | Actual observed value |
| `ExpectedValueJson` | `nvarchar(max)` | `NULL` | Expected value snapshot |
| `FailureMessage` | `nvarchar(1000)` | `NULL` | Diagnostic mismatch message |
| `EvaluatedAt` | `datetime2(3)` | `NOT NULL`, Default `SYSUTCDATETIME()` | Evaluation UTC timestamp |

---

## 3. API Endpoints Specification

All endpoints produce and consume `application/json` (unless accepting `multipart/form-data` for file upload). Protected endpoints require the HTTP header:  
`Authorization: Bearer <access_token>`

### 3.1 Authentication Module (`/api/auth`)

#### `POST /api/auth/register` `[Implemented]`
* **Authorization:** Public
* **Description:** Registers a new local user account, hashes the password with BCrypt, persists an initial refresh token, and returns a JWT access token.
* **Request Body:**
```json
{
  "email": "ahmed@example.com",
  "password": "SecurePass123!",
  "displayName": "Ahmed Mohamed"
}
```
* **Success Response (`200 OK`):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "k9vX2mP8...",
  "refreshTokenExpiresAt": "2026-12-13T07:00:00Z",
  "user": {
    "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    "email": "ahmed@example.com",
    "displayName": "Ahmed Mohamed",
    "authProvider": "Local"
  }
}
```
* **Error Codes:** `400 Bad Request` (validation failure), `409 Conflict` (email already registered), `500 Internal Server Error`.

#### `POST /api/auth/login` `[Implemented]`
* **Authorization:** Public
* **Description:** Authenticates a local user via email and password, issues a new refresh token, and returns a signed JWT access token.
* **Request Body:**
```json
{
  "email": "ahmed@example.com",
  "password": "SecurePass123!"
}
```
* **Success Response (`200 OK`):** Same `AuthResponse` schema as `/api/auth/register`.
* **Error Codes:** `400 Bad Request`, `401 Unauthorized` (invalid credentials or inactive account), `500 Internal Server Error`.

#### `POST /api/auth/firebase-login` `[Implemented]`
* **Authorization:** Public
* **Description:** Verifies a Google Firebase ID token via `FirebaseAdmin`, upserts the user record by `FirebaseUid` or `Email`, and issues backend JWT and refresh tokens.
* **Request Body:**
```json
{
  "idToken": "eyJhbGciOiJSUzI1NiIsImtpZCI6Ii..."
}
```
* **Success Response (`200 OK`):** Same `AuthResponse` schema with `"authProvider": "Firebase"`.
* **Error Codes:** `400 Bad Request`, `401 Unauthorized` (expired/invalid/revoked Firebase token), `500 Internal Server Error`.

#### `GET /api/auth/me` `[Implemented]`
* **Authorization:** Authenticated (`[Authorize]`)
* **Description:** Extracts and returns the authenticated user's identity claims directly from the validated JWT bearer token.
* **Success Response (`200 OK`):**
```json
{
  "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "email": "ahmed@example.com",
  "displayName": "Ahmed Mohamed"
}
```
* **Error Codes:** `401 Unauthorized`.

#### `POST /api/auth/refresh` `[Planned]`
* **Authorization:** Public (requires valid refresh token)
* **Description:** Validates an active `RefreshToken` by its SHA-256 hash, revokes it (`ReplacedByTokenHash`), and issues a rotated JWT + refresh token pair.
* **Request Body:**
```json
{
  "refreshToken": "k9vX2mP8..."
}
```
* **Success Response (`200 OK`):** Returns rotated `AuthResponse`.
* **Error Codes:** `400 Bad Request`, `401 Unauthorized` (expired, revoked, or unknown refresh token).

#### `POST /api/auth/logout` `[Planned]`
* **Authorization:** Authenticated
* **Description:** Revokes the user's active refresh token (`RevokedAt = SYSUTCDATETIME()`), terminating the session.
* **Request Body:**
```json
{
  "refreshToken": "k9vX2mP8..."
}
```
* **Success Response (`204 No Content` / `200 OK`):**
```json
{
  "message": "Logged out successfully."
}
```
* **Error Codes:** `400 Bad Request`, `401 Unauthorized`.

---

### 3.2 Projects Module (`/api/projects`) `[Planned]`

All project endpoints enforce ownership (`Project.OwnerUserId == currentUserId`).

#### `GET /api/projects` `[Planned]`
* **Authorization:** Authenticated
* **Query Parameters:** `?includeArchived=false&page=1&pageSize=20`
* **Description:** Lists projects owned by the authenticated user.
* **Success Response (`200 OK`):**
```json
{
  "items": [
    {
      "id": "a1b2c3d4-0000-0000-0000-000000000001",
      "name": "E-Commerce Checkout API",
      "description": "Automated regression suite for payment and order services",
      "isArchived": false,
      "createdAt": "2026-12-01T10:00:00Z"
    }
  ],
  "totalCount": 1
}
```
* **Error Codes:** `401 Unauthorized`.

#### `POST /api/projects` `[Planned]`
* **Authorization:** Authenticated
* **Description:** Creates a new testing project workspace.
* **Request Body:**
```json
{
  "name": "E-Commerce Checkout API",
  "description": "Automated regression suite for payment and order services"
}
```
* **Success Response (`201 Created`):** Returns the created project object.
* **Error Codes:** `400 Bad Request`, `401 Unauthorized`.

#### `GET /api/projects/{projectId}` `[Planned]`
* **Authorization:** Authenticated (Owner)
* **Description:** Retrieves project details along with active specification summary, environment count, and test suite count.
* **Success Response (`200 OK`):**
```json
{
  "id": "a1b2c3d4-0000-0000-0000-000000000001",
  "name": "E-Commerce Checkout API",
  "description": "Automated regression suite for payment and order services",
  "isArchived": false,
  "activeSpecificationId": "b2c3d4e5-0000-0000-0000-000000000002",
  "environmentCount": 2,
  "testSuiteCount": 3,
  "createdAt": "2026-12-01T10:00:00Z"
}
```
* **Error Codes:** `401 Unauthorized`, `403 Forbidden`, `404 Not Found`.

#### `PUT /api/projects/{projectId}` `[Planned]`
* **Authorization:** Authenticated (Owner)
* **Description:** Updates project name, description, or archive status.
* **Request Body:**
```json
{
  "name": "E-Commerce Checkout API v2",
  "description": "Updated scope",
  "isArchived": false
}
```
* **Success Response (`200 OK`):** Returns updated project object.
* **Error Codes:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict` (RowVersion concurrency mismatch).

#### `DELETE /api/projects/{projectId}` `[Planned]`
* **Authorization:** Authenticated (Owner)
* **Description:** Soft-archives or deletes a project owned by the user.
* **Success Response (`204 No Content`)**
* **Error Codes:** `401 Unauthorized`, `403 Forbidden`, `404 Not Found`.

---

### 3.3 API Specifications & Endpoints Module `[Planned]`

#### `POST /api/projects/{projectId}/specifications/import` `[Planned]`
* **Authorization:** Authenticated (Owner)
* **Description:** Imports an OpenAPI JSON/YAML document via file upload or remote URL, computes SHA-256 `ContentHash` for deduplication, increments `VersionNumber`, marks it as `IsActive = true`, and parses `Endpoints`, `EndpointParameters`, and `EndpointResponses`.
* **Request Body (JSON URL or raw spec mode):**
```json
{
  "name": "Checkout Service OpenAPI",
  "sourceUrl": "https://api.example.com/swagger/v1/swagger.json",
  "specificationJson": null
}
```
* **Success Response (`201 Created`):**
```json
{
  "id": "b2c3d4e5-0000-0000-0000-000000000002",
  "projectId": "a1b2c3d4-0000-0000-0000-000000000001",
  "name": "Checkout Service OpenAPI",
  "versionNumber": 1,
  "openApiVersion": "3.0.3",
  "apiTitle": "Checkout API",
  "apiVersion": "1.0.0",
  "endpointsParsed": 14,
  "isActive": true,
  "importedAt": "2026-12-06T07:15:00Z"
}
```
* **Error Codes:** `400 Bad Request` (invalid OpenAPI format or unreachable URL), `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict` (identical `ContentHash` already imported).

#### `GET /api/projects/{projectId}/specifications` `[Planned]`
* **Authorization:** Authenticated (Owner)
* **Description:** Lists all imported specification versions for a project.
* **Success Response (`200 OK`):** Array of specification summaries.
* **Error Codes:** `401 Unauthorized`, `403 Forbidden`, `404 Not Found`.

#### `GET /api/specifications/{specId}/endpoints` `[Planned]`
* **Authorization:** Authenticated (Owner)
* **Description:** Lists all parsed `Endpoints` (with parameters and response schemas) for a given `ApiSpecification`.
* **Success Response (`200 OK`):**
```json
[
  {
    "id": "c3d4e5f6-0000-0000-0000-000000000003",
    "path": "/api/orders/{orderId}",
    "httpMethod": "GET",
    "operationId": "getOrderById",
    "summary": "Retrieve order details",
    "deprecated": false,
    "parameters": [
      {
        "name": "orderId",
        "location": "path",
        "dataType": "string",
        "isRequired": true
      }
    ],
    "responses": [
      { "responseKey": "200", "statusCode": 200, "mediaType": "application/json" },
      { "responseKey": "404", "statusCode": 404, "mediaType": "application/json" }
    ]
  }
]
```
* **Error Codes:** `401 Unauthorized`, `403 Forbidden`, `404 Not Found`.

---

### 3.4 Environments & Variables Module `[Planned]`

#### `GET /api/projects/{projectId}/environments` `[Planned]`
* **Authorization:** Authenticated (Owner)
* **Description:** Lists all configured environments (`BaseUrl`, `IsDefault`) for a project.
* **Success Response (`200 OK`):** Array of `ApiEnvironment` DTOs.
* **Error Codes:** `401 Unauthorized`, `403 Forbidden`, `404 Not Found`.

#### `POST /api/projects/{projectId}/environments` `[Planned]`
* **Authorization:** Authenticated (Owner)
* **Description:** Creates a new execution environment and optionally marks it as the project default.
* **Request Body:**
```json
{
  "name": "Staging",
  "baseUrl": "https://staging-api.example.com",
  "description": "Pre-production QA environment",
  "isDefault": true
}
```
* **Success Response (`201 Created`):** Returns created environment DTO.
* **Error Codes:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `409 Conflict` (duplicate environment name).

#### `PUT /api/environments/{environmentId}/variables` `[Planned]`
* **Authorization:** Authenticated (Owner)
* **Description:** Upserts environment variables. Variables with `isSecret: true` are encrypted into `EncryptedValue` and masked in responses.
* **Request Body:**
```json
{
  "variables": [
    { "name": "API_KEY", "value": "sk_test_12345", "isSecret": true },
    { "name": "LOCALE", "value": "en-US", "isSecret": false }
  ]
}
```
* **Success Response (`200 OK`):**
```json
[
  { "id": "...", "name": "API_KEY", "value": "********", "isSecret": true },
  { "id": "...", "name": "LOCALE", "value": "en-US", "isSecret": false }
]
```
* **Error Codes:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`.

---

### 3.5 Test Suites, Test Cases & AI Generation Module `[Planned]`

#### `POST /api/projects/{projectId}/test-suites` `[Planned]`
* **Authorization:** Authenticated (Owner)
* **Description:** Creates a new empty `TestSuite` within a project.
* **Request Body:**
```json
{
  "name": "Order Lifecycle Regression",
  "description": "End-to-end creation, retrieval, and cancellation tests"
}
```
* **Success Response (`201 Created`):** Returns created `TestSuite` DTO.
* **Error Codes:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `409 Conflict`.

#### `POST /api/test-suites/{suiteId}/generate-ai` `[Planned]`
* **Authorization:** Authenticated (Owner)
* **Description:** Dispatches the project's active `ApiSpecification` (or selected `Endpoint` IDs) to the **FastAPI + Google Gemini** microservice. Parses the AI-generated test plan into `TestCases`, `TestCaseRequests`, `TestAssertions`, and `TestCaseExtractions` with `Source = Generated`.
* **Request Body:**
```json
{
  "apiSpecificationId": "b2c3d4e5-0000-0000-0000-000000000002",
  "endpointIds": [],
  "categories": ["Functional", "Validation", "Negative", "Boundary", "Security"]
}
```
* **Success Response (`201 Created`):**
```json
{
  "testSuiteId": "d4e5f6a7-0000-0000-0000-000000000004",
  "generatedCount": 18,
  "testCases": [
    {
      "id": "e5f6a7b8-0000-0000-0000-000000000005",
      "name": "Create Order - Valid Payload (201)",
      "category": "Functional",
      "source": "Generated",
      "priority": 1,
      "sortOrder": 1
    }
  ]
}
```
* **Error Codes:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `502 Bad Gateway` (AI microservice failure).

#### `POST /api/test-suites/{suiteId}/test-cases` `[Planned]`
* **Authorization:** Authenticated (Owner)
* **Description:** Manually creates a `TestCase` with its `TestCaseRequest`, `TestAssertions`, and `TestCaseExtractions` (`Source = Manual`).
* **Request Body:**
```json
{
  "endpointId": "c3d4e5f6-0000-0000-0000-000000000003",
  "name": "Get Order - Non-Existent ID Returns 404",
  "category": "Negative",
  "priority": 2,
  "onFailure": "Continue",
  "request": {
    "pathParametersJson": "{\"orderId\": \"00000000-0000-0000-0000-000000000000\"}",
    "headersJson": "{\"Authorization\": \"Bearer {{AUTH_TOKEN}}\"}",
    "timeoutMilliseconds": 10000
  },
  "assertions": [
    {
      "assertionType": "StatusCode",
      "operator": "Equal",
      "expectedValueJson": "404",
      "sortOrder": 1
    }
  ],
  "extractions": []
}
```
* **Success Response (`201 Created`):** Returns created `TestCase` DTO.
* **Error Codes:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`.

---

### 3.6 Test Runs & Execution Results Module `[Planned]`

#### `POST /api/test-suites/{suiteId}/runs` `[Planned]`
* **Authorization:** Authenticated (Owner)
* **Description:** Creates a `TestRun` record with `Status = Queued` and enqueues a background job in **Hangfire** to execute all enabled `TestCases` against the specified `ApiEnvironment`.
* **Request Body:**
```json
{
  "environmentId": "f6a7b8c9-0000-0000-0000-000000000006",
  "triggerType": "Manual"
}
```
* **Success Response (`202 Accepted`):**
```json
{
  "id": "11223344-0000-0000-0000-000000000007",
  "testSuiteId": "d4e5f6a7-0000-0000-0000-000000000004",
  "environmentId": "f6a7b8c9-0000-0000-0000-000000000006",
  "status": "Queued",
  "totalTests": 18,
  "createdAt": "2026-12-06T07:20:00Z"
}
```
* **Error Codes:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`.

#### `GET /api/test-runs/{runId}` `[Planned]`
* **Authorization:** Authenticated (Owner)
* **Description:** Polls live execution progress, summary counts (`PassedTests`, `FailedTests`, `SkippedTests`), and per-case `TestResult` + `AssertionResult` details.
* **Success Response (`200 OK`):**
```json
{
  "id": "11223344-0000-0000-0000-000000000007",
  "status": "Running",
  "totalTests": 18,
  "passedTests": 11,
  "failedTests": 1,
  "skippedTests": 0,
  "startedAt": "2026-12-06T07:20:01Z",
  "completedAt": null,
  "results": [
    {
      "testCaseId": "e5f6a7b8-0000-0000-0000-000000000005",
      "status": "Passed",
      "requestMethod": "POST",
      "requestUrl": "https://staging-api.example.com/api/orders",
      "responseStatusCode": 201,
      "durationMilliseconds": 142,
      "assertionResults": [
        {
          "assertionType": "StatusCode",
          "status": "Passed",
          "actualValueJson": "201",
          "expectedValueJson": "201"
        }
      ]
    }
  ]
}
```
* **Error Codes:** `401 Unauthorized`, `403 Forbidden`, `404 Not Found`.

#### `POST /api/test-runs/{runId}/cancel` `[Planned]`
* **Authorization:** Authenticated (Owner)
* **Description:** Signals cancellation to the active Hangfire job and marks the `TestRun` as `Cancelled`.
* **Success Response (`200 OK`):** Returns updated `TestRun` status.
* **Error Codes:** `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict` (run already completed).

---

## 4. Core Workflows & Security

### 4.1 Critical Workflow Sequence Diagrams

#### Workflow A: Authentication & Token Issuance (Local, Firebase & Refresh)

```mermaid
sequenceDiagram
    actor User as Frontend Client
    participant Auth as AuthController
    participant MediatR as MediatR Handler
    participant Firebase as Firebase Admin SDK
    participant DB as SQL Server

    alt Local Login
        User->>Auth: POST /api/auth/login (email, password)
        Auth->>MediatR: Send(LoginCommand)
        MediatR->>DB: Query User by Email
        MediatR->>MediatR: Verify BCrypt PasswordHash
    else Google Firebase OAuth
        User->>Auth: POST /api/auth/firebase-login (idToken)
        Auth->>MediatR: Send(FirebaseLoginCommand)
        MediatR->>Firebase: VerifyIdTokenAsync(idToken)
        Firebase-->>MediatR: Decoded UID & Email
        MediatR->>DB: Upsert User (by FirebaseUid or Email)
    end

    MediatR->>MediatR: Generate JWT (15m) + RefreshToken (7d)
    MediatR->>DB: Insert RefreshToken (SHA-256 TokenHash)
    MediatR-->>Auth: AuthResponse
    Auth-->>User: 200 OK { token, refreshToken, user }
```

#### Workflow B: OpenAPI Ingestion & AI Test Generation (Planned)

```mermaid
sequenceDiagram
    actor User as Frontend Client
    participant API as Backend API
    participant DB as SQL Server
    participant AI as FastAPI + Gemini AI

    User->>API: POST /api/projects/{id}/specifications/import
    API->>API: Compute SHA-256 ContentHash & Parse OpenAPI
    API->>DB: Save ApiSpecification, Endpoints, Parameters, Responses
    API-->>User: 201 Created (Specification & Parsed Endpoints)

    User->>API: POST /api/test-suites/{id}/generate-ai
    API->>DB: Load Active ApiSpecification & Endpoints
    API->>AI: POST /generate-tests (OpenAPI JSON + Categories)
    AI->>AI: Google Gemini Analyzes Schemas & Edge Cases
    AI-->>API: Structured TestCases, Requests, Assertions & Extractions
    API->>DB: Persist TestCases (Source = Generated)
    API-->>User: 201 Created (Generated Test Cases)
```

#### Workflow C: Resilient Background Test Execution via Hangfire (Planned)

```mermaid
sequenceDiagram
    actor User as Frontend Client
    participant API as Backend API
    participant HF as Hangfire Worker
    participant DB as SQL Server
    participant Target as Target API

    User->>API: POST /api/test-suites/{id}/runs
    API->>DB: Insert TestRun (Status = Queued)
    API->>HF: Enqueue Execution Job(testRunId)
    API-->>User: 202 Accepted { runId, status: "Queued" }

    HF->>DB: Update TestRun (Status = Running)
    HF->>DB: Load Ordered TestCases & Decrypt EnvironmentVariables

    loop For Each Enabled TestCase (by SortOrder)
        HF->>HF: Substitute {{variables}} from Env & Prior Extractions
        HF->>Target: Send HTTP Request (Polly Retry + Timeout)
        Target-->>HF: HTTP Response (Status, Headers, Body, Latency)
        HF->>HF: Evaluate TestAssertions & Run TestCaseExtractions
        HF->>DB: Persist TestResult & AssertionResults
        alt OnFailure == Stop and Test Failed
            HF->>DB: Mark Remaining Cases Skipped
        end
    end

    HF->>DB: Update TestRun (Status = Passed/Failed, Counts, CompletedAt)

    loop Live Polling
        User->>API: GET /api/test-runs/{runId}
        API->>DB: Fetch TestRun & TestResults
        API-->>User: 200 OK (Live Progress & Assertion Details)
    end
```

---

### 4.2 Security & Validation Strategy

1. **Password Hashing:** Local passwords are never stored in plaintext. `PasswordHasher` uses `BCrypt.Net-Next` (`EnhancedHashPassword` / `EnhancedVerify`), applying per-user cryptographic salting and adaptive work factors.
2. **Stateless JWT & Stateful Refresh Tokens:**
   * Access tokens are signed using **HMAC-SHA256** (`Jwt:SecretKey`) with strict validation of `Issuer`, `Audience`, `Lifetime`, and `IssuerSigningKey` (default lifetime: **15 minutes**).
   * Refresh tokens are 64-byte cryptographically random values (`RandomNumberGenerator.GetBytes(64)`). Only their **SHA-256 hex digest** (`TokenHash`) is persisted in `RefreshTokens`, preventing token theft from database read exposure.
3. **Federated OAuth Verification:** `FirebaseAuthService` validates Google Sign-In ID tokens server-side using the official `FirebaseAdmin` SDK initialized via service-account credentials.
4. **Access Control Model:** The system currently uses **owner-based authorization** without RBAC roles. Every project-scoped resource traces ownership back to `Project.OwnerUserId` matched against the authenticated user's `NameIdentifier` JWT claim.
5. **Secret Environment Variable Protection:** `EnvironmentVariables` enforces a database-level `CHECK` constraint (`CK_EnvironmentVariables_SecretStorage`) guaranteeing that secret variables (`IsSecret = 1`) store only `EncryptedValue` (`varbinary(max)`) while `Value` remains `NULL`.
6. **Input Validation & Concurrency:**
   * All MediatR commands are validated via **FluentValidation** (`RegisterCommandValidator`, `LoginCommandValidator`, `FirebaseLoginCommandValidator`, plus planned feature validators), returning structured `400 Bad Request` payloads.
   * `Users` and `Projects` include SQL Server `rowversion` concurrency tokens to prevent lost updates.
   * `AuthController` enforces explicit try/catch mapping for `ValidationException` (`400`), `UnauthorizedAccessException` (`401`), `InvalidOperationException` (`409`), and unhandled exceptions (`500`, logged via `ILogger` without leaking stack traces).

---

## 5. Implementation Roadmap & Current Status

| Module / Capability | Status | Details & Current Milestone |
|---|---|---|
| **Clean Architecture & Solution Setup** | **Completed** | 4-project solution (`API`, `Application`, `Domain`, `Infrastructure`), MediatR, FluentValidation, DI wiring, Dockerfile, and `HANDOVER.md`. |
| **Database Schema & Migrations** | **Completed** | All 17 domain entities, 10 enums, Fluent API configurations, check constraints, indexes, and 6 EF Core migrations applied. |
| **Local & Firebase Authentication** | **Completed** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/firebase-login`, `GET /api/auth/me` with BCrypt, JWT, and `RefreshToken` persistence. |
| **OpenAPI / Scalar Documentation** | **Completed** | Interactive Swagger UI (`/swagger`) and Scalar UI (`/scalar/v1`) with XML documentation and JWT Bearer auth support. |
| **Token Refresh & Logout** | **In Progress** | `RefreshTokens` table and issuance are implemented; `POST /api/auth/refresh` and `POST /api/auth/logout` endpoints are pending. |
| **Projects & Environments CRUD** | **Planned** | Controllers, CQRS handlers, and secret encryption service for `Projects`, `ApiEnvironment`, and `EnvironmentVariables`. |
| **OpenAPI Specification Parser** | **Planned** | Endpoint to upload/fetch OpenAPI JSON/YAML, compute `ContentHash`, and populate `Endpoints`, `EndpointParameters`, and `EndpointResponses`. |
| **AI Test Generation (FastAPI + Gemini)** | **Planned** | Typed HTTP client integrating with the Python FastAPI + Google Gemini microservice to generate and persist `TestCases`, `TestAssertions`, and `TestCaseExtractions`. |
| **Resilient Execution Engine (Hangfire)** | **Planned** | Hangfire server integration, resilient HTTP runner (timeouts, retries, `{{variable}}` chaining), assertion evaluator, and live `TestRun` status endpoints. |
