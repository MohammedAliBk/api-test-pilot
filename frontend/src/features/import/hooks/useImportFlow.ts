import { useMemo, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { TestCategory } from '@/lib/api';
import { readSpec, SpecError, type Spec, type SpecServer } from '@/lib/openapi';
import { emptyProgress, generateTests } from '../api/generateTests';
import { DEFAULT_CATEGORIES } from '../categories';
import { SAMPLE_FILE_NAME, SAMPLE_SPEC } from '../sample';

export type ImportStep = 'source' | 'endpoints' | 'generate' | 'done';

const LINK_ERROR =
  'We could not open this link. The site may not allow it. Download the file and upload it instead.';

const isHttpUrl = (value: string) => /^https?:\/\/[^\s/]+/.test(value.trim());

function serverFor(spec: Spec, url: string): SpecServer {
  const trimmed = url.trim();
  return spec.servers.find((s) => s.url === trimmed) ?? { url: trimmed, name: new URL(trimmed).host };
}

export function useImportFlow() {
  const [step, setStep] = useState<ImportStep>('source');
  const [spec, setSpec] = useState<Spec | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [categories, setCategories] = useState<TestCategory[]>(DEFAULT_CATEGORIES);
  const [suiteName, setSuiteName] = useState('');
  const [serverUrl, setServerUrl] = useState('');
  const [isReading, setIsReading] = useState(false);
  const [sourceError, setSourceError] = useState('');
  const progress = useRef(emptyProgress());
  /** Rises with every import, so a slow earlier read cannot replace a newer one. */
  const latest = useRef(0);

  const queryClient = useQueryClient();
  const generation = useMutation({
    mutationFn: () =>
      generateTests(
        {
          spec: spec!,
          endpointIds: selected,
          categories,
          suiteName: suiteName.trim(),
          server: serverFor(spec!, serverUrl),
        },
        progress.current
      ),
    // A retry could write the tests twice, so only the user starts one.
    retry: false,
    onSuccess: () => {
      setStep('done');
      // The new project and suite are missing from every list loaded before.
      void queryClient.invalidateQueries();
    },
  });

  const load = async (read: () => Promise<string>, fileName: string) => {
    const id = ++latest.current;
    setSourceError('');
    setIsReading(true);
    try {
      const next = readSpec(await read(), fileName);
      if (id !== latest.current) return;
      progress.current = emptyProgress();
      generation.reset();
      setSpec(next);
      setSelected(new Set(next.endpoints.filter((e) => !e.deprecated).map((e) => e.id)));
      setSuiteName(`${next.title} tests`);
      setServerUrl(next.servers[0]?.url ?? '');
      setStep('endpoints');
    } catch (error) {
      if (id !== latest.current) return;
      setSourceError(error instanceof SpecError ? error.message : 'We could not open this file. Try again.');
    } finally {
      if (id === latest.current) setIsReading(false);
    }
  };

  const loadFile = (file: File | null | undefined) => {
    if (file) void load(() => file.text(), file.name);
  };

  const loadUrl = (value: string) => {
    const url = value.trim();
    if (!isHttpUrl(url)) {
      setSourceError('Enter a full link that starts with https://');
      return;
    }
    const fileName = url.split(/[?#]/)[0].split('/').pop() || new URL(url).host;
    void load(async () => {
      const response = await fetch(url).catch(() => null);
      if (!response?.ok) throw new SpecError(LINK_ERROR);
      return response.text();
    }, fileName);
  };

  const toggleEndpoints = (ids: string[], isOn: boolean) =>
    setSelected((current) => {
      const next = new Set(current);
      ids.forEach((id) => (isOn ? next.add(id) : next.delete(id)));
      return next;
    });

  const toggleCategory = (id: TestCategory, isOn: boolean) =>
    setCategories((current) => (isOn ? [...current, id] : current.filter((c) => c !== id)));

  const reset = () => {
    latest.current++;
    progress.current = emptyProgress();
    generation.reset();
    setSpec(null);
    setSourceError('');
    setIsReading(false);
    setCategories(DEFAULT_CATEGORIES);
    setStep('source');
  };

  const canGenerate = useMemo(
    () => categories.length > 0 && suiteName.trim() !== '' && isHttpUrl(serverUrl),
    [categories, suiteName, serverUrl]
  );

  return {
    step,
    setStep,
    spec,
    selected,
    toggleEndpoints,
    categories,
    toggleCategory,
    suiteName,
    setSuiteName,
    serverUrl,
    setServerUrl,
    isReading,
    sourceError,
    clearSourceError: () => setSourceError(''),
    loadFile,
    loadUrl,
    loadSample: () => void load(async () => SAMPLE_SPEC, SAMPLE_FILE_NAME),
    canGenerate,
    generate: () => generation.mutate(),
    isGenerating: generation.isPending,
    generateError: generation.error?.message ?? '',
    result: generation.data,
    reset,
  };
}

export type ImportFlow = ReturnType<typeof useImportFlow>;
