import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import type { Spec, SpecEndpoint } from '@/lib/openapi';
import { cn } from '@/lib/utils';
import type { ImportFlow } from '../hooks/useImportFlow';

function groupByTag(endpoints: SpecEndpoint[]): [string, SpecEndpoint[]][] {
  const groups = new Map<string, SpecEndpoint[]>();
  for (const endpoint of endpoints) {
    groups.set(endpoint.tag, [...(groups.get(endpoint.tag) ?? []), endpoint]);
  }
  return [...groups];
}

const METHOD_COLOR: Partial<Record<SpecEndpoint['method'], string>> = {
  DELETE: 'text-destructive',
  GET: 'text-muted-foreground',
};

interface EndpointGroupProps {
  tag: string;
  endpoints: SpecEndpoint[];
  flow: ImportFlow;
}

const EndpointGroup: React.FC<EndpointGroupProps> = ({ tag, endpoints, flow }) => {
  const count = endpoints.filter((e) => flow.selected.has(e.id)).length;
  return (
    <div role="group" aria-label={tag}>
      <div className="sticky top-0 z-10 flex items-center gap-3 border-b bg-muted px-3 py-2 text-sm font-medium">
        <Checkbox
          aria-label={`All ${tag}`}
          checked={count === endpoints.length || (count > 0 && 'indeterminate')}
          onCheckedChange={(checked) =>
            flow.toggleEndpoints(
              endpoints.map((e) => e.id),
              checked !== false
            )
          }
        />
        {tag}
        <span className="ml-auto text-xs font-normal text-muted-foreground">
          {count} of {endpoints.length}
        </span>
      </div>
      {endpoints.map((endpoint) => (
        <label
          key={endpoint.id}
          className="flex cursor-pointer items-center gap-3 border-b px-3 py-2.5 text-sm hover:bg-muted/50"
        >
          <Checkbox
            aria-label={endpoint.id}
            checked={flow.selected.has(endpoint.id)}
            onCheckedChange={(checked) => flow.toggleEndpoints([endpoint.id], checked === true)}
          />
          <span
            className={cn(
              'w-14 shrink-0 font-mono text-xs font-medium',
              METHOD_COLOR[endpoint.method] ?? 'text-primary'
            )}
          >
            {endpoint.method}
          </span>
          <span className="min-w-0 truncate font-mono text-[13px]">{endpoint.path}</span>
          {endpoint.deprecated ? (
            <Badge variant="outline" className="font-normal text-muted-foreground">
              Deprecated
            </Badge>
          ) : (
            <span className="ml-auto hidden max-w-[45%] shrink-0 truncate text-muted-foreground sm:block">
              {endpoint.summary}
            </span>
          )}
        </label>
      ))}
    </div>
  );
};

export const EndpointsStep: React.FC<{ flow: ImportFlow; spec: Spec }> = ({ flow, spec }) => {
  const [query, setQuery] = useState('');
  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return groupByTag(
      spec.endpoints.filter((e) => `${e.id} ${e.summary} ${e.tag}`.toLowerCase().includes(needle))
    );
  }, [query, spec]);

  return (
    <Card className="flex min-h-0 flex-col">
      <CardHeader>
        <CardTitle>Which endpoints should we test?</CardTitle>
        <CardDescription>
          {spec.title} {spec.version}. Deprecated endpoints start unchecked.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex min-h-0 flex-col gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            aria-label="Search endpoints"
            placeholder="Search endpoints"
            className="pl-8"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <div className="max-h-96 overflow-y-auto rounded-md border md:max-h-none">
          {groups.map(([tag, endpoints]) => (
            <EndpointGroup key={tag} tag={tag} endpoints={endpoints} flow={flow} />
          ))}
          {!groups.length && (
            <p className="p-8 text-center text-sm text-muted-foreground">No endpoint matches "{query}".</p>
          )}
        </div>
      </CardContent>
      <CardFooter className="justify-between">
        <span className="text-sm text-muted-foreground">
          {flow.selected.size} of {spec.endpoints.length} selected
        </span>
        <Button disabled={!flow.selected.size} onClick={() => flow.setStep('generate')}>
          Continue
        </Button>
      </CardFooter>
    </Card>
  );
};
