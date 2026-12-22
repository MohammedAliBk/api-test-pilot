import { useEffect } from 'react';
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import type { SplitProblem } from '../problem';

/** Shows the messages of the server under their fields and moves the focus to the first one. */
export function useServerErrors<T extends FieldValues>(
  form: UseFormReturn<T>,
  fields: SplitProblem['fields'],
  isLoading: boolean
): void {
  const { setError } = form;
  useEffect(() => {
    // The inputs are disabled while loading, and a disabled input takes no focus.
    if (isLoading) return;
    Object.entries(fields).forEach(([name, message], index) =>
      setError(name as Path<T>, { type: 'server', message }, { shouldFocus: index === 0 })
    );
  }, [fields, isLoading, setError]);
}
