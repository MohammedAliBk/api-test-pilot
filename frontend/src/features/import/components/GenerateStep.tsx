import React from 'react';
import { CircleAlert, Loader2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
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
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Spec } from '@/lib/openapi';
import { plural } from '@/lib/plural';
import { CATEGORIES } from '../categories';
import type { ImportFlow } from '../hooks/useImportFlow';

/** Offers the servers from the file, or asks for one when the file names none. */
const ServerField: React.FC<{ flow: ImportFlow; spec: Spec }> = ({ flow, spec }) =>
  spec.servers.length ? (
    <Select value={flow.serverUrl} onValueChange={flow.setServerUrl} disabled={flow.isGenerating}>
      <SelectTrigger id="import-server">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {spec.servers.map((server) => (
          <SelectItem key={server.url} value={server.url}>
            {server.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ) : (
    <Input
      id="import-server"
      inputMode="url"
      placeholder="https://staging.example.com"
      value={flow.serverUrl}
      onChange={(event) => flow.setServerUrl(event.target.value)}
      disabled={flow.isGenerating}
    />
  );

export const GenerateStep: React.FC<{ flow: ImportFlow; spec: Spec }> = ({ flow, spec }) => (
  <Card>
    <CardHeader>
      <CardTitle>What should the tests cover?</CardTitle>
      <CardDescription>You review every test before it runs.</CardDescription>
    </CardHeader>
    <CardContent className="grid gap-6">
      {flow.generateError && (
        <Alert variant="destructive">
          <CircleAlert className="size-4" />
          <AlertTitle>We could not write the tests</AlertTitle>
          <AlertDescription>{flow.generateError}</AlertDescription>
        </Alert>
      )}
      <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
        {CATEGORIES.map(({ id, description }) => (
          <div key={id} className="flex items-start gap-3">
            <Checkbox
              id={`category-${id}`}
              className="mt-0.5"
              checked={flow.categories.includes(id)}
              onCheckedChange={(checked) => flow.toggleCategory(id, checked === true)}
              disabled={flow.isGenerating}
            />
            <Label htmlFor={`category-${id}`} className="grid gap-1.5 leading-none">
              {id}
              <span className="font-normal leading-snug text-muted-foreground">{description}</span>
            </Label>
          </div>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="import-suite">Suite name</Label>
          <Input
            id="import-suite"
            value={flow.suiteName}
            onChange={(event) => flow.setSuiteName(event.target.value)}
            disabled={flow.isGenerating}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="import-server">Run against</Label>
          <ServerField flow={flow} spec={spec} />
        </div>
      </div>
    </CardContent>
    <CardFooter>
      <Button
        size="lg"
        className="w-full"
        disabled={!flow.canGenerate || flow.isGenerating}
        onClick={flow.generate}
      >
        {flow.isGenerating && <Loader2 className="animate-spin" />}
        {flow.isGenerating
          ? 'Writing tests'
          : `Generate tests for ${plural(flow.selected.size, 'endpoint')}`}
      </Button>
    </CardFooter>
  </Card>
);
