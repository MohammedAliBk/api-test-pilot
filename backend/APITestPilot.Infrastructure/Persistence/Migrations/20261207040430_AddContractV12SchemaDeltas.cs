using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace APITestPilot.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddContractV12SchemaDeltas : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_TestCases_TestSuites_TestSuiteId",
                table: "TestCases");

            migrationBuilder.DropColumn(
                name: "VariablesJson",
                table: "TestSuites");

            migrationBuilder.RenameColumn(
                name: "TestSuiteId",
                table: "TestCases",
                newName: "TestScenarioId");

            migrationBuilder.RenameIndex(
                name: "IX_TestCases_TestSuiteId_SortOrder",
                table: "TestCases",
                newName: "IX_TestCases_TestScenarioId_SortOrder");

            migrationBuilder.RenameIndex(
                name: "IX_TestCases_TestSuiteId_IsEnabled",
                table: "TestCases",
                newName: "IX_TestCases_TestScenarioId_IsEnabled");

            migrationBuilder.AddColumn<bool>(
                name: "IsParallelSafe",
                table: "TestSuites",
                type: "bit",
                nullable: false,
                defaultValue: true);

            migrationBuilder.AlterColumn<Guid>(
                name: "TestSuiteId",
                table: "TestRuns",
                type: "uniqueidentifier",
                nullable: true,
                oldClrType: typeof(Guid),
                oldType: "uniqueidentifier");

            migrationBuilder.AddColumn<Guid>(
                name: "ApiSpecificationId",
                table: "TestRuns",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "WarningsJson",
                table: "TestRuns",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "AttemptCount",
                table: "TestResults",
                type: "int",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.AddColumn<string>(
                name: "ConcurrencyResultJson",
                table: "TestResults",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "CurlCommand",
                table: "TestResults",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ExtractedVariablesJson",
                table: "TestResults",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SkipReason",
                table: "TestResults",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ConcurrencyConfigJson",
                table: "TestCases",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "DelayBeforeMs",
                table: "TestCases",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "RetryPolicyJson",
                table: "TestCases",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AlterColumn<bool>(
                name: "IsRequired",
                table: "TestCaseExtractions",
                type: "bit",
                nullable: false,
                defaultValue: true,
                oldClrType: typeof(bool),
                oldType: "bit");

            migrationBuilder.AddColumn<string>(
                name: "FallbackPathsJson",
                table: "TestCaseExtractions",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "TestScenarios",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false, defaultValueSql: "NEWSEQUENTIALID()"),
                    TestSuiteId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    SortOrder = table.Column<int>(type: "int", nullable: false),
                    Name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Description = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    ScenarioType = table.Column<string>(type: "varchar(30)", unicode: false, maxLength: 30, nullable: false),
                    IsParallelSafe = table.Column<bool>(type: "bit", nullable: false, defaultValue: true),
                    VariablesJson = table.Column<string>(type: "nvarchar(max)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TestScenarios", x => x.Id);
                    table.CheckConstraint("CK_TestScenarios_ScenarioType", "[ScenarioType] IN ('HappyPath','Boundary','Negative','Security','Concurrency','Validation')");
                    table.ForeignKey(
                        name: "FK_TestScenarios_TestSuites_TestSuiteId",
                        column: x => x.TestSuiteId,
                        principalTable: "TestSuites",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_TestRuns_ApiSpecificationId_CreatedAt",
                table: "TestRuns",
                columns: new[] { "ApiSpecificationId", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_TestScenarios_TestSuiteId_SortOrder",
                table: "TestScenarios",
                columns: new[] { "TestSuiteId", "SortOrder" },
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_TestCases_TestScenarios_TestScenarioId",
                table: "TestCases",
                column: "TestScenarioId",
                principalTable: "TestScenarios",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_TestRuns_ApiSpecifications_ApiSpecificationId",
                table: "TestRuns",
                column: "ApiSpecificationId",
                principalTable: "ApiSpecifications",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_TestCases_TestScenarios_TestScenarioId",
                table: "TestCases");

            migrationBuilder.DropForeignKey(
                name: "FK_TestRuns_ApiSpecifications_ApiSpecificationId",
                table: "TestRuns");

            migrationBuilder.DropTable(
                name: "TestScenarios");

            migrationBuilder.DropIndex(
                name: "IX_TestRuns_ApiSpecificationId_CreatedAt",
                table: "TestRuns");

            migrationBuilder.DropColumn(
                name: "IsParallelSafe",
                table: "TestSuites");

            migrationBuilder.DropColumn(
                name: "ApiSpecificationId",
                table: "TestRuns");

            migrationBuilder.DropColumn(
                name: "WarningsJson",
                table: "TestRuns");

            migrationBuilder.DropColumn(
                name: "AttemptCount",
                table: "TestResults");

            migrationBuilder.DropColumn(
                name: "ConcurrencyResultJson",
                table: "TestResults");

            migrationBuilder.DropColumn(
                name: "CurlCommand",
                table: "TestResults");

            migrationBuilder.DropColumn(
                name: "ExtractedVariablesJson",
                table: "TestResults");

            migrationBuilder.DropColumn(
                name: "SkipReason",
                table: "TestResults");

            migrationBuilder.DropColumn(
                name: "ConcurrencyConfigJson",
                table: "TestCases");

            migrationBuilder.DropColumn(
                name: "DelayBeforeMs",
                table: "TestCases");

            migrationBuilder.DropColumn(
                name: "RetryPolicyJson",
                table: "TestCases");

            migrationBuilder.DropColumn(
                name: "FallbackPathsJson",
                table: "TestCaseExtractions");

            migrationBuilder.RenameColumn(
                name: "TestScenarioId",
                table: "TestCases",
                newName: "TestSuiteId");

            migrationBuilder.RenameIndex(
                name: "IX_TestCases_TestScenarioId_SortOrder",
                table: "TestCases",
                newName: "IX_TestCases_TestSuiteId_SortOrder");

            migrationBuilder.RenameIndex(
                name: "IX_TestCases_TestScenarioId_IsEnabled",
                table: "TestCases",
                newName: "IX_TestCases_TestSuiteId_IsEnabled");

            migrationBuilder.AddColumn<string>(
                name: "VariablesJson",
                table: "TestSuites",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AlterColumn<Guid>(
                name: "TestSuiteId",
                table: "TestRuns",
                type: "uniqueidentifier",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"),
                oldClrType: typeof(Guid),
                oldType: "uniqueidentifier",
                oldNullable: true);

            migrationBuilder.AlterColumn<bool>(
                name: "IsRequired",
                table: "TestCaseExtractions",
                type: "bit",
                nullable: false,
                oldClrType: typeof(bool),
                oldType: "bit",
                oldDefaultValue: true);

            migrationBuilder.AddForeignKey(
                name: "FK_TestCases_TestSuites_TestSuiteId",
                table: "TestCases",
                column: "TestSuiteId",
                principalTable: "TestSuites",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }
    }
}
