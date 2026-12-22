import React, { useState } from 'react';
import { CircleAlert, Eye, EyeOff } from 'lucide-react';
import { useFormContext } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  useFormField,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';

/** The field's error with an icon, so it does not rely on colour alone. */
export const FieldError: React.FC = () => {
  const { error, formMessageId } = useFormField();
  if (!error?.message) return null;
  return (
    <p id={formMessageId} role="alert" className="flex items-start gap-1.5 text-sm text-destructive">
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      {String(error.message)}
    </p>
  );
};

export interface AuthFieldProps extends React.ComponentProps<typeof Input> {
  name: string;
  label: string;
  hint?: string;
}

export const AuthField: React.FC<AuthFieldProps> = ({ name, label, hint, type, ...props }) => {
  const { control } = useFormContext();
  const [isVisible, setIsVisible] = useState(false);
  const isPassword = type === 'password';

  return (
    <FormField
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <div className="relative">
            <FormControl>
              <Input
                {...props}
                {...field}
                type={isPassword && isVisible ? 'text' : type}
                className={isPassword ? 'pr-10' : undefined}
              />
            </FormControl>
            {isPassword && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-0 top-0 text-muted-foreground hover:bg-transparent"
                aria-label={isVisible ? 'Hide password' : 'Show password'}
                onClick={() => setIsVisible(!isVisible)}
              >
                {isVisible ? <EyeOff /> : <Eye />}
              </Button>
            )}
          </div>
          {hint && !fieldState.error && <FormDescription>{hint}</FormDescription>}
          <FieldError />
        </FormItem>
      )}
    />
  );
};
