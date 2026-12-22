import React, { useRef } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { navigateTo } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { LEGAL_CONTENT, type LegalPageId } from './content';
import { useActiveSection } from './useActiveSection';

export interface LegalPageProps {
  page: LegalPageId;
  backLabel: string;
  onBack: () => void;
}

export const LegalPage: React.FC<LegalPageProps> = ({ page, backLabel, onBack }) => {
  const { title, sections } = LEGAL_CONTENT[page];
  const article = useRef<HTMLElement>(null);
  const active = useActiveSection(article);

  const scrollTo = (index: number) => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    article.current
      ?.querySelectorAll('section')
      [index].scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  return (
    <div className="min-h-svh bg-background">
      <header className="sticky top-0 z-20 border-b bg-background">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5 sm:px-8">
          <span className="font-semibold">Drag API</span>
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ArrowLeft />
            {backLabel}
          </Button>
        </div>
      </header>

      <main>
        <div className="mx-auto grid max-w-5xl gap-5 px-5 pt-10 sm:px-8 sm:pt-14">
          <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
          <Tabs value={page} onValueChange={(next) => navigateTo(`/${next as LegalPageId}`)}>
            <TabsList className="border">
              <TabsTrigger value="terms">Terms</TabsTrigger>
              <TabsTrigger value="privacy">Privacy</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <div className="mx-auto grid max-w-5xl gap-12 px-5 py-10 sm:px-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:py-14">
          <nav aria-label="On this page" className="hidden lg:block">
            <ul className="sticky top-28 grid gap-1">
              {sections.map((section, index) => (
                <li key={section.title}>
                  <Button
                    variant="ghost"
                    aria-current={index === active ? 'true' : undefined}
                    className={cn(
                      'h-auto w-full justify-start whitespace-normal py-2 text-left font-normal text-muted-foreground',
                      index === active && 'bg-accent font-medium text-foreground'
                    )}
                    onClick={() => scrollTo(index)}
                  >
                    {section.title}
                  </Button>
                </li>
              ))}
            </ul>
          </nav>

          <article ref={article} className="grid max-w-[65ch] gap-11">
            {sections.map((section) => (
              <section key={section.title} className="scroll-mt-24">
                <h2 className="text-xl font-semibold tracking-tight">{section.title}</h2>
                <div className="mt-4 grid gap-4 leading-7 text-muted-foreground">
                  {section.paragraphs.map(({ term, text, isListItem }) => (
                    <p key={text} className={cn(isListItem && 'border-l pl-4')}>
                      {term && <strong className="block font-medium text-foreground">{term}</strong>}
                      {text}
                    </p>
                  ))}
                </div>
              </section>
            ))}
          </article>
        </div>
      </main>
    </div>
  );
};
