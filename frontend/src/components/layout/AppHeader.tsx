import React from 'react';
import { SidebarTrigger } from '@/components/ui/sidebar';

/** Small screens only: the sidebar is a closed drawer there, so its own button is out of reach. */
export const AppHeader: React.FC = () => (
  <header className="flex h-14 shrink-0 items-center px-4 md:hidden">
    <SidebarTrigger />
  </header>
);
