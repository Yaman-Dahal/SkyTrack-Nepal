import React from 'react';
import { clsx } from 'clsx';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  helperText?: string;
  options?: { value: string; label: string }[];
  placeholder?: string;
  children?: React.ReactNode;
  icon?: React.ReactNode;
  onValueChange?: (value: string) => void;
}

// Radix-style compound components for compatibility
export const SelectTrigger = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement> & { className?: string }>(
  ({ className, children, ...props }, ref) => (
    <div ref={ref} className={clsx('relative', className)} {...props}>{children}</div>
  )
);
SelectTrigger.displayName = 'SelectTrigger';

export const SelectValue = React.forwardRef<HTMLSpanElement, React.HTMLAttributes<HTMLSpanElement> & { placeholder?: string }>(
  ({ className, placeholder, ...props }, ref) => (
    <span ref={ref} className={className} {...props}>{placeholder}</span>
  )
);
SelectValue.displayName = 'SelectValue';

export const SelectContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, children, ...props }, ref) => (
    <div ref={ref} className={className} {...props}>{children}</div>
  )
);
SelectContent.displayName = 'SelectContent';

export const SelectItem = React.forwardRef<HTMLOptionElement, React.OptionHTMLAttributes<HTMLOptionElement> & { value: string }>(
  ({ className, children, value, ...props }, ref) => (
    <option ref={ref} value={value} className={className} {...props}>{children}</option>
  )
);
SelectItem.displayName = 'SelectItem';

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, helperText, options, placeholder, children, icon, id, value, onValueChange, onChange, ...props }, ref) => {
    const selectId = id || label?.toLowerCase().replace(/\s+/g, '-');

    // Extract options from children if present
    const childOptions: { value: string; label: string }[] = [];
    React.Children.forEach(children, (child) => {
      if (React.isValidElement(child) && child.type === SelectContent) {
        const contentProps = child.props as { children?: React.ReactNode };
        React.Children.forEach(contentProps.children, (item) => {
          if (React.isValidElement(item) && item.type === SelectItem) {
            const itemProps = item.props as { value?: string; children?: React.ReactNode };
            childOptions.push({ value: itemProps.value || '', label: String(itemProps.children ?? '') });
          }
        });
      }
    });

    const finalOptions = options || childOptions;

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={selectId} className="block text-sm font-medium text-slate-300 mb-1.5">
            {label}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            value={value}
            onChange={(event) => {
              onValueChange?.(event.target.value);
              onChange?.(event);
            }}
            className={clsx(
              'w-full bg-slate-900/50 border border-slate-700 text-slate-100 rounded-xl transition-all duration-200 appearance-none',
              'focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent focus:ring-offset-2 focus:ring-offset-slate-950',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              'hover:border-slate-600',
              error && 'border-red-500 focus:ring-red-500',
              'pl-4 pr-10 py-3',
              className
            )}
            aria-invalid={error ? 'true' : 'false'}
            {...props}
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {finalOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-500">
            {icon || (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            )}
          </div>
        </div>
        {error && (
          <p className="mt-1.5 text-sm text-red-400 flex items-center gap-1">
            {error}
          </p>
        )}
        {helperText && !error && (
          <p className="mt-1.5 text-sm text-slate-500">{helperText}</p>
        )}
      </div>
    );
  }
);

Select.displayName = 'Select';