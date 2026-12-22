import React from 'react';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { AppHeader } from './AppHeader';
import { AppSidebar } from './AppSidebar';

export interface AppShellProps {
  children: React.ReactNode;
  onSignOut?: () => void;
  userEmail?: string;
  userName?: string;
}

export const AppShell: React.FC<AppShellProps> = ({ children, ...user }) => (
  <SidebarProvider>
    <AppSidebar {...user} />
    <SidebarInset className="min-w-0 md:h-svh">
      <AppHeader />
      <div className="w-full flex-1 px-4 pb-20 pt-6 md:min-h-0 md:overflow-y-auto md:py-8">{children}</div>
    </SidebarInset>
  </SidebarProvider>
);
