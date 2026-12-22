import { ChartColumn, House, ListChecks, Play, Upload, type LucideIcon } from 'lucide-react';

export interface NavItem {
  to: '/' | '/upload' | '/cases' | '/runs' | '/reports';
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Overview', icon: House },
  { to: '/upload', label: 'Upload spec', icon: Upload },
  { to: '/cases', label: 'Test cases', icon: ListChecks },
  { to: '/runs', label: 'Test runs', icon: Play },
  { to: '/reports', label: 'Reports', icon: ChartColumn },
];
