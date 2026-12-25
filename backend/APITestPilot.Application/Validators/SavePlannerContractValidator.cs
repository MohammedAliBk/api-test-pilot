using APITestPilot.Application.Contracts.Shared;
using APITestPilot.Application.Features.Planner.Commands;
using APITestPilot.Application.Features.Planner.DTOs;
using APITestPilot.Domain.Enums;
using FluentValidation;

namespace APITestPilot.Application.Validators;

public class SavePlannerContractValidator : AbstractValidator<SavePlannerContractCommand>
{
    private static readonly HashSet<string> AllowedHttpMethods = new(StringComparer.OrdinalIgnoreCase)
    {
        "GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS", "TRACE"
    };

    public SavePlannerContractValidator()
    {
        RuleFor(x => x.UserId)
            .NotEmpty().WithMessage("Authenticated user ID is required.");

        RuleFor(x => x.SpecId)
            .NotEmpty().WithMessage("Specification ID is required.");

        RuleFor(x => x.Plan)
            .NotNull().WithMessage("Planner contract payload is required.");

        When(x => x.Plan is not null, () =>
        {
            RuleFor(x => x.Plan.ContractVersion)
                .Equal(SavePlannerContractCommandHandler.SupportedContractVersion)
                .WithMessage($"ContractVersion must be '{SavePlannerContractCommandHandler.SupportedContractVersion}'.");

            RuleFor(x => x.Plan.Specification)
                .NotNull().WithMessage("Specification metadata is required.");

            When(x => x.Plan.Specification is not null, () =>
            {
                RuleFor(x => x.Plan.Specification.ApiTitle)
                    .NotEmpty().WithMessage("specification.apiTitle is required.");

                RuleFor(x => x.Plan.Specification.ApiVersion)
                    .NotEmpty().WithMessage("specification.apiVersion is required.");
            });

            RuleFor(x => x.Plan.SuitesPlan)
                .NotNull().WithMessage("suitesPlan is required.");

            When(x => x.Plan.SuitesPlan is not null, () =>
            {
                RuleFor(x => x.Plan.SuitesPlan)
                    .Must(HasUniqueSuiteNames)
                    .WithMessage("Suite names within suitesPlan must be unique (case-insensitive).");

                RuleForEach(x => x.Plan.SuitesPlan).SetValidator(new PlannedSuiteValidator());
            });

            When(x => x.Plan.Warnings is not null, () =>
            {
                RuleForEach(x => x.Plan.Warnings).SetValidator(new ContractWarningValidator());
            });
        });
    }

    private static bool HasUniqueSuiteNames(IReadOnlyList<PlannedSuiteDto> suites)
    {
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var suite in suites)
        {
            if (string.IsNullOrWhiteSpace(suite.SuiteName))
                continue;

            if (!seen.Add(suite.SuiteName.Trim()))
                return false;
        }
        return true;
    }

    private sealed class PlannedSuiteValidator : AbstractValidator<PlannedSuiteDto>
    {
        public PlannedSuiteValidator()
        {
            RuleFor(x => x.SuiteName)
                .NotEmpty().WithMessage("suiteName is required.")
                .MaximumLength(160).WithMessage("suiteName must not exceed 160 characters.");

            RuleFor(x => x.Description)
                .MaximumLength(1000).WithMessage("description must not exceed 1000 characters.");

            RuleFor(x => x.InvolvedEndpoints)
                .NotNull().WithMessage("involvedEndpoints is required.");

            When(x => x.InvolvedEndpoints is not null, () =>
            {
                RuleForEach(x => x.InvolvedEndpoints).SetValidator(new ContractEndpointValidator());
            });

            RuleFor(x => x.PlannedScenarios)
                .NotNull().WithMessage("plannedScenarios is required.");

            When(x => x.PlannedScenarios is not null, () =>
            {
                RuleForEach(x => x.PlannedScenarios).SetValidator(new PlannedScenarioValidator());
            });
        }
    }

    private sealed class PlannedScenarioValidator : AbstractValidator<PlannedScenarioDto>
    {
        public PlannedScenarioValidator()
        {
            RuleFor(x => x.Name)
                .NotEmpty().WithMessage("plannedScenario.name is required.")
                .MaximumLength(200).WithMessage("plannedScenario.name must not exceed 200 characters.");

            RuleFor(x => x.Type)
                .NotEmpty().WithMessage("plannedScenario.type is required.")
                .Must(BeValidScenarioType)
                .WithMessage($"plannedScenario.type must be one of: {string.Join(", ", Enum.GetNames<ScenarioType>())}.");
        }

        private static bool BeValidScenarioType(string? type)
        {
            return !string.IsNullOrWhiteSpace(type) &&
                   Enum.TryParse<ScenarioType>(type.Trim(), ignoreCase: true, out _);
        }
    }

    private sealed class ContractEndpointValidator : AbstractValidator<ContractEndpointDto>
    {
        public ContractEndpointValidator()
        {
            RuleFor(x => x.Method)
                .NotEmpty().WithMessage("endpoint.method is required.")
                .Must(m => AllowedHttpMethods.Contains(m.Trim()))
                .WithMessage($"endpoint.method must be one of: {string.Join(", ", AllowedHttpMethods)}.");

            RuleFor(x => x.Path)
                .NotEmpty().WithMessage("endpoint.path is required.");
        }
    }

    private sealed class ContractWarningValidator : AbstractValidator<ContractWarningDto>
    {
        public ContractWarningValidator()
        {
            RuleFor(x => x.Code)
                .NotEmpty().WithMessage("warning.code is required.");

            RuleFor(x => x.Message)
                .NotEmpty().WithMessage("warning.message is required.");

            When(x => x.Endpoint is not null, () =>
            {
                RuleFor(x => x.Endpoint!).SetValidator(new ContractEndpointValidator());
            });
        }
    }
}
