import React from 'react';
import { Link } from '@tanstack/react-router';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { plural } from '@/lib/plural';
import { cn } from '@/lib/utils';
import { useImportFlow, type ImportStep } from '../hooks/useImportFlow';
import { EndpointsStep } from './EndpointsStep';
import { GenerateStep } from './GenerateStep';
import { SourceStep } from './SourceStep';

const STEPS: ImportStep[] = ['source', 'endpoints', 'generate'];

interface StepRowProps {
  index: number;
  current: number;
  title: string;
  /** One line about the choice made, shown once the step is finished. */
  summary: string;
  onChange?: () => void;
  /** Lets the open step shrink to the window. Its content has to scroll by itself. */
  fitsWindow?: boolean;
  children: React.ReactNode;
}

/** Finished steps fold into one line, so the page only ever shows one decision. */
const StepRow: React.FC<StepRowProps> = ({
  index,
  current,
  title,
  summary,
  onChange,
  fitsWindow,
  children,
}) => {
  const isFinished = index < current;
  const isCurrent = index === current;
  return (
    <li
      className={cn(
        'relative flex shrink-0 gap-4 pb-8 last:pb-0 md:pb-6',
        isCurrent && fitsWindow && 'md:min-h-80 md:shrink'
      )}
    >
      {index < STEPS.length - 1 && (
        <span
          aria-hidden="true"
          className={cn('absolute bottom-0 left-3.5 top-8 w-px', isFinished ? 'bg-primary' : 'bg-border')}
        />
      )}
      <span
        className={cn(
          'flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-medium',
          isFinished && 'border-primary bg-primary text-primary-foreground',
          isCurrent && 'border-primary text-primary',
          !isFinished && !isCurrent && 'text-muted-foreground'
        )}
      >
        {isFinished ? <Check className="size-3.5" aria-label="Done" /> : index + 1}
      </span>
      {isCurrent ? (
        <div aria-current="step" className="flex min-w-0 flex-1 flex-col">{children}</div>
      ) : (
        <div className="flex min-h-7 min-w-0 flex-1 items-center gap-3 text-sm">
          <span className={cn('font-medium', !isFinished && 'text-muted-foreground')}>{title}</span>
          {isFinished && (
            <span className="min-w-0 flex-1 truncate text-muted-foreground">{summary}</span>
          )}
          {isFinished && onChange && (
            <Button variant="ghost" size="sm" aria-label={`Change: ${title}`} onClick={onChange}>
              Change
            </Button>
          )}
        </div>
      )}
    </li>
  );
};

export const ImportSteps: React.FC = () => {
  const flow = useImportFlow();
  const { spec } = flow;
  const isDone = flow.step === 'done';
  const current = isDone ? STEPS.length : STEPS.indexOf(flow.step);
  const changeTo = (step: ImportStep) =>
    isDone || flow.isGenerating ? undefined : () => flow.setStep(step);

  return (
    <>
      <ol className="mt-8 flex min-h-0 flex-col">
        <StepRow
          index={0}
          current={current}
          title="Add file"
          summary={spec ? `${spec.fileName}, ${plural(spec.endpoints.length, 'endpoint')}` : ''}
          onChange={changeTo('source')}
        >
          <SourceStep flow={flow} />
        </StepRow>
        <StepRow
          index={1}
          current={current}
          title="Choose endpoints"
          summary={`${plural(flow.selected.size, 'endpoint')} selected`}
          onChange={changeTo('endpoints')}
          fitsWindow
        >
          {spec && <EndpointsStep flow={flow} spec={spec} />}
        </StepRow>
        <StepRow
          index={2}
          current={current}
          title="Generate tests"
          summary={`${flow.suiteName.trim()}, ${plural(flow.categories.length, 'type')}`}
        >
          {spec && <GenerateStep flow={flow} spec={spec} />}
        </StepRow>
      </ol>

      {isDone && flow.result && (
        <div className="mt-8 flex flex-wrap items-center gap-3 border-t pt-6">
          <div className="flex-1" role="status">
            <p className="font-medium">Your tests are ready</p>
            <p className="text-sm text-muted-foreground">
              We wrote {plural(flow.result.count, 'test')}. Review them, then start the first run.
            </p>
          </div>
          <Button variant="outline" onClick={flow.reset}>
            Import another
          </Button>
          <Button asChild>
            <Link
              to="/cases"
              search={{ project: flow.result.projectId, suite: flow.result.suiteId }}
            >
              Review tests
            </Link>
          </Button>
        </div>
      )}
    </>
  );
};
