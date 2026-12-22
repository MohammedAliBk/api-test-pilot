import React, { useEffect, useState } from 'react';
import { Logo } from '@/components/ui/Logo';
import { DragonCanvas } from './DragonCanvas';

const LARGE_SCREEN = '(min-width: 1024px)';

/** Phones never mount the animation, so they do not load or run it. */
function useLargeScreen(): boolean {
  const [isLarge, setIsLarge] = useState(() => window.matchMedia(LARGE_SCREEN).matches);
  useEffect(() => {
    const query = window.matchMedia(LARGE_SCREEN);
    const onChange = () => setIsLarge(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return isLarge;
}

export const AuthLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isLarge = useLargeScreen();
  return (
    <div className="grid min-h-svh bg-background lg:h-svh lg:grid-cols-2">
      <main className="flex min-h-0 flex-col px-5 sm:px-10 lg:overflow-y-auto">
        <div className="flex h-16 shrink-0 items-center gap-2.5">
          <Logo className="size-6" />
          <span className="font-semibold">Drag API</span>
        </div>
        <div className="mx-auto my-auto w-full max-w-sm pb-12 pt-4 lg:pb-20">{children}</div>
      </main>
      {isLarge && (
        <div className="relative overflow-hidden border-l bg-muted/40">
          <DragonCanvas className="absolute inset-0 size-full [mask-image:radial-gradient(closest-side,black_80%,transparent)]" />
        </div>
      )}
    </div>
  );
};
