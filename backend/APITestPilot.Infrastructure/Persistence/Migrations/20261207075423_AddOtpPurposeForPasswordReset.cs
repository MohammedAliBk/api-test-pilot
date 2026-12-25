using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace APITestPilot.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddOtpPurposeForPasswordReset : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_EmailVerificationOtps_UserId_CreatedAt",
                table: "EmailVerificationOtps");

            migrationBuilder.AddColumn<string>(
                name: "Purpose",
                table: "EmailVerificationOtps",
                type: "varchar(30)",
                unicode: false,
                maxLength: 30,
                nullable: false,
                defaultValue: "EmailVerification");

            migrationBuilder.CreateIndex(
                name: "IX_EmailVerificationOtps_UserId_Purpose_CreatedAt",
                table: "EmailVerificationOtps",
                columns: new[] { "UserId", "Purpose", "CreatedAt" });

            migrationBuilder.AddCheckConstraint(
                name: "CK_EmailVerificationOtps_Purpose",
                table: "EmailVerificationOtps",
                sql: "[Purpose] IN ('EmailVerification','PasswordReset')");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_EmailVerificationOtps_UserId_Purpose_CreatedAt",
                table: "EmailVerificationOtps");

            migrationBuilder.DropCheckConstraint(
                name: "CK_EmailVerificationOtps_Purpose",
                table: "EmailVerificationOtps");

            migrationBuilder.DropColumn(
                name: "Purpose",
                table: "EmailVerificationOtps");

            migrationBuilder.CreateIndex(
                name: "IX_EmailVerificationOtps_UserId_CreatedAt",
                table: "EmailVerificationOtps",
                columns: new[] { "UserId", "CreatedAt" });
        }
    }
}
