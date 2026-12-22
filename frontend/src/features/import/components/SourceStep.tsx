import React, { useRef, useState } from 'react';
import { CircleAlert, FileJson, FileUp } from 'lucide-react';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import type { ImportFlow } from '../hooks/useImportFlow';

const Reading: React.FC = () => (
  <>
    <FileJson className="size-8 text-primary" aria-hidden="true" />
    <div className="grid w-48 gap-2" role="status">
      <p className="text-sm font-medium">Reading endpoints</p>
      <Skeleton className="h-2" />
      <Skeleton className="h-2 w-3/4 justify-self-center" />
    </div>
  </>
);

const FileDrop: React.FC<{ flow: ImportFlow }> = ({ flow }) => {
  const [isOver, setIsOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  return (
    <div
      className={cn(
        'flex h-48 flex-col items-center justify-center gap-4 rounded-lg border border-dashed p-6 text-center transition-colors',
        isOver && 'border-primary bg-primary/5'
      )}
      onDragOver={(event) => {
        event.preventDefault();
        setIsOver(true);
      }}
      onDragLeave={() => setIsOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setIsOver(false);
        flow.loadFile(event.dataTransfer.files[0]);
      }}
    >
      {flow.isReading ? (
        <Reading />
      ) : (
        <>
          <FileUp className="size-8 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
          <p className="text-sm text-muted-foreground">Drop the file here, or pick it from your device</p>
          <input
            ref={input}
            type="file"
            hidden
            aria-label="API file"
            accept=".json,.yaml,.yml"
            onChange={(event) => {
              flow.loadFile(event.target.files?.[0]);
              // Lets the same file be picked again after it was fixed.
              event.target.value = '';
            }}
          />
          <Button onClick={() => input.current?.click()}>Choose file</Button>
        </>
      )}
    </div>
  );
};

const LinkForm: React.FC<{ flow: ImportFlow }> = ({ flow }) => {
  const [url, setUrl] = useState('');
  return (
    <form
      className="grid gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        flow.loadUrl(url);
      }}
    >
      <Label htmlFor="import-url">Link to the file</Label>
      <div className="flex gap-2">
        <Input
          id="import-url"
          inputMode="url"
          placeholder="https://api.example.com/openapi.json"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
        />
        <Button type="submit" variant="outline" disabled={flow.isReading}>
          {flow.isReading ? 'Importing' : 'Import'}
        </Button>
      </div>
    </form>
  );
};

export const SourceStep: React.FC<{ flow: ImportFlow }> = ({ flow }) => (
  <Card>
    <CardHeader>
      <CardTitle>Add your API file</CardTitle>
      <CardDescription>OpenAPI 3 or Swagger 2, as JSON or YAML.</CardDescription>
    </CardHeader>
    <CardContent className="grid gap-4">
      {flow.sourceError && (
        <Alert variant="destructive">
          <CircleAlert className="size-4" />
          <AlertTitle>We could not read this file</AlertTitle>
          <AlertDescription>{flow.sourceError}</AlertDescription>
        </Alert>
      )}
      <Tabs defaultValue="file" onValueChange={flow.clearSourceError}>
        <TabsList>
          <TabsTrigger value="file">Upload file</TabsTrigger>
          <TabsTrigger value="link">From a link</TabsTrigger>
        </TabsList>
        <TabsContent value="file" className="mt-4">
          <FileDrop flow={flow} />
        </TabsContent>
        <TabsContent value="link" className="mt-4">
          <LinkForm flow={flow} />
        </TabsContent>
      </Tabs>
    </CardContent>
    <CardFooter className="text-sm text-muted-foreground">
      No file yet?
      <Button
        variant="link"
        className="px-1.5 text-link"
        disabled={flow.isReading}
        onClick={flow.loadSample}
      >
        Use a sample API
      </Button>
    </CardFooter>
  </Card>
);
