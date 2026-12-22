import { useEffect, useState, type RefObject } from 'react';

/** Distance from the top of the window at which a section counts as being read. */
const READING_LINE = 130;

/** The index of the section being read, for highlighting the table of contents. */
export function useActiveSection(article: RefObject<HTMLElement>): number {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const update = () => {
      const sections = [...(article.current?.querySelectorAll('section') ?? [])];
      const page = document.documentElement;
      const atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= page.scrollHeight - 4;
      const passed = sections.filter((s) => s.getBoundingClientRect().top <= READING_LINE).length;
      setActive(atEnd ? sections.length - 1 : Math.max(0, passed - 1));
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [article]);

  return active;
}
