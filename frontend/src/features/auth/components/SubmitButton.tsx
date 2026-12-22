import React from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface SubmitButtonProps {
  isLoading: boolean;
  label: string;
  loadingLabel: string;
}

export const SubmitButton: React.FC<SubmitButtonProps> = ({ isLoading, label, loadingLabel }) => (
  <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
    {isLoading && <Loader2 className="animate-spin" />}
    {isLoading ? loadingLabel : label}
  </Button>
);
