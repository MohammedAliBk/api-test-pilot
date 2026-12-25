using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace APITestPilot.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddApiSpecificationIngestionFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "BaseUrl",
                table: "ApiSpecifications",
                type: "nvarchar(2048)",
                maxLength: 2048,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "EndpointsCount",
                table: "ApiSpecifications",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "EndpointsSummaryJson",
                table: "ApiSpecifications",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SecuritySchemesJson",
                table: "ApiSpecifications",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SourceType",
                table: "ApiSpecifications",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SourceUrl",
                table: "ApiSpecifications",
                type: "nvarchar(2048)",
                maxLength: 2048,
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "UserId",
                table: "ApiSpecifications",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_ApiSpecifications_UserId_ImportedAt",
                table: "ApiSpecifications",
                columns: new[] { "UserId", "ImportedAt" });

            migrationBuilder.AddForeignKey(
                name: "FK_ApiSpecifications_Users_UserId",
                table: "ApiSpecifications",
                column: "UserId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_ApiSpecifications_Users_UserId",
                table: "ApiSpecifications");

            migrationBuilder.DropIndex(
                name: "IX_ApiSpecifications_UserId_ImportedAt",
                table: "ApiSpecifications");

            migrationBuilder.DropColumn(
                name: "BaseUrl",
                table: "ApiSpecifications");

            migrationBuilder.DropColumn(
                name: "EndpointsCount",
                table: "ApiSpecifications");

            migrationBuilder.DropColumn(
                name: "EndpointsSummaryJson",
                table: "ApiSpecifications");

            migrationBuilder.DropColumn(
                name: "SecuritySchemesJson",
                table: "ApiSpecifications");

            migrationBuilder.DropColumn(
                name: "SourceType",
                table: "ApiSpecifications");

            migrationBuilder.DropColumn(
                name: "SourceUrl",
                table: "ApiSpecifications");

            migrationBuilder.DropColumn(
                name: "UserId",
                table: "ApiSpecifications");
        }
    }
}
