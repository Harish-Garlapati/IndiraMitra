'use client';

import * as React from 'react';
import { Eye, EyeOff, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { error?: boolean }
>(({ className, error, ...props }, ref) => (
  <input
    ref={ref}
    aria-invalid={error || undefined}
    className={cn(
      'flex h-10 w-full rounded-md border bg-surface px-3 py-2 text-[14px] text-ink-primary placeholder:text-ink-muted transition-colors duration-150 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-ink-muted',
      error
        ? 'border-rose-400 focus:border-rose-600 focus:ring-rose-500/20'
        : 'border-line-strong focus:border-brand-700 focus:ring-brand-600/20',
      className,
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export const PasswordInput = React.forwardRef<
  HTMLInputElement,
  Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> & { error?: boolean }
>(({ className, error, ...props }, ref) => {
  const [visible, setVisible] = React.useState(false);
  return (
    <div className="relative">
      <Input
        ref={ref}
        type={visible ? 'text' : 'password'}
        error={error}
        className={cn('pr-10', className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-ink-muted hover:bg-surface-muted hover:text-ink-primary"
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
});
PasswordInput.displayName = 'PasswordInput';

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search...',
  className,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> & {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className={cn('relative', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="pl-9 pr-8"
        {...props}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-ink-muted hover:bg-surface-muted hover:text-ink-primary"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { error?: boolean }
>(({ className, error, ...props }, ref) => (
  <textarea
    ref={ref}
    aria-invalid={error || undefined}
    className={cn(
      'flex min-h-[88px] w-full rounded-md border bg-surface px-3 py-2 text-[14px] text-ink-primary placeholder:text-ink-muted transition-colors duration-150 focus:outline-none focus:ring-2 disabled:bg-surface-subtle',
      error
        ? 'border-rose-400 focus:border-rose-600 focus:ring-rose-500/20'
        : 'border-line-strong focus:border-brand-700 focus:ring-brand-600/20',
      className,
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement> & { error?: boolean }
>(({ className, children, error, ...props }, ref) => (
  <select
    ref={ref}
    aria-invalid={error || undefined}
    className={cn(
      'flex h-10 w-full rounded-md border bg-surface px-3 py-2 text-[14px] text-ink-primary transition-colors duration-150 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-ink-muted',
      error
        ? 'border-rose-400 focus:border-rose-600 focus:ring-rose-500/20'
        : 'border-line-strong focus:border-brand-700 focus:ring-brand-600/20',
      className,
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = 'Select';

export const Checkbox = React.forwardRef<
  HTMLInputElement,
  Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    type="checkbox"
    className={cn(
      'h-4 w-4 rounded border-line-strong text-brand-700 accent-brand-700 focus:ring-2 focus:ring-brand-600/30',
      className,
    )}
    {...props}
  />
));
Checkbox.displayName = 'Checkbox';

export function Label({
  className,
  required,
  children,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement> & { required?: boolean }) {
  return (
    <label
      className={cn('block text-[13px] font-medium text-ink-primary mb-1.5', className)}
      {...props}
    >
      {children}
      {required && (
        <span className="ml-1 text-rose-600" aria-hidden="true">
          *
        </span>
      )}
    </label>
  );
}

export function FieldError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1 text-[12px] font-medium text-rose-700">
      {message}
    </p>
  );
}

export function FieldHint({ children }: { children: React.ReactNode }) {
  return <p className="mt-1 text-[12px] text-ink-muted">{children}</p>;
}
