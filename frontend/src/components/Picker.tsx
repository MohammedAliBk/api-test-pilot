import React from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export interface PickerProps {
  label: string;
  value: string | undefined;
  options: { id: string; name: string }[];
  onChange: (id: string) => void;
}

/** Chooses one of the saved items, such as a project or a suite. */
export const Picker: React.FC<PickerProps> = ({ label, value, options, onChange }) => (
  <Select value={value ?? ''} onValueChange={onChange} disabled={!options.length}>
    <SelectTrigger aria-label={label}>
      <SelectValue placeholder={`No ${label.toLowerCase()}`} />
    </SelectTrigger>
    <SelectContent>
      {options.map(({ id, name }) => (
        <SelectItem key={id} value={id}>
          {name}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);
