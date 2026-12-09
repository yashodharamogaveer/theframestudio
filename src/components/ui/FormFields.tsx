import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes, ReactNode } from 'react';

interface FieldWrapperProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
}

export function FieldWrapper({ label, htmlFor, required, hint, error, children }: FieldWrapperProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-xs font-semibold text-[#16221B] tracking-wide">
        {label}
        {required && <span className="text-[#9E2A2B] ml-1" aria-hidden="true">*</span>}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-[#5E5B52]">{hint}</p>}
      {error && (
        <p role="alert" className="text-xs font-medium text-[#9E2A2B]">
          {error}
        </p>
      )}
    </div>
  );
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Input({ label, error, hint, id, className = '', ...props }: InputProps) {
  const inputEl = (
    <input
      id={id}
      aria-invalid={Boolean(error)}
      className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#FCFBF8] border text-sm text-[#16221B] placeholder:text-[#8C8577] transition-colors ${
        error
          ? 'border-[#9E2A2B] focus:border-[#9E2A2B]'
          : 'border-[#D8D0C0] hover:border-[#B8974F] focus:border-[#162C22]'
      } ${className}`}
      {...props}
    />
  );

  if (!label) return inputEl;
  return (
    <FieldWrapper label={label} htmlFor={id} required={props.required} hint={hint} error={error}>
      {inputEl}
    </FieldWrapper>
  );
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Textarea({ label, error, hint, id, className = '', rows = 4, ...props }: TextareaProps) {
  const el = (
    <textarea
      id={id}
      rows={rows}
      aria-invalid={Boolean(error)}
      className={`w-full px-3.5 py-2.5 rounded-xl bg-[#FCFBF8] border text-sm text-[#16221B] placeholder:text-[#8C8577] transition-colors resize-y ${
        error
          ? 'border-[#9E2A2B] focus:border-[#9E2A2B]'
          : 'border-[#D8D0C0] hover:border-[#B8974F] focus:border-[#162C22]'
      } ${className}`}
      {...props}
    />
  );

  if (!label) return el;
  return (
    <FieldWrapper label={label} htmlFor={id} required={props.required} hint={hint} error={error}>
      {el}
    </FieldWrapper>
  );
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
  options: Array<{ value: string; label: string }>;
}

export function Select({ label, error, hint, id, options, className = '', ...props }: SelectProps) {
  const el = (
    <select
      id={id}
      aria-invalid={Boolean(error)}
      className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#FCFBF8] border text-sm text-[#16221B] transition-colors cursor-pointer ${
        error
          ? 'border-[#9E2A2B] focus:border-[#9E2A2B]'
          : 'border-[#D8D0C0] hover:border-[#B8974F] focus:border-[#162C22]'
      } ${className}`}
      {...props}
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );

  if (!label) return el;
  return (
    <FieldWrapper label={label} htmlFor={id} required={props.required} hint={hint} error={error}>
      {el}
    </FieldWrapper>
  );
}

interface ToggleSwitchProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}

export function ToggleSwitch({ label, description, checked, onChange, disabled }: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="w-full min-h-[44px] flex items-center justify-between gap-4 py-2 px-3 rounded-xl border border-[#E4DED1] bg-[#FCFBF8] hover:bg-[#F7F4ED] text-left transition-colors disabled:opacity-50 cursor-pointer"
    >
      <div className="min-w-0">
        <p className="text-sm font-medium text-[#16221B]">{label}</p>
        {description && <p className="text-xs text-[#5E5B52] mt-0.5">{description}</p>}
      </div>
      <span
        aria-hidden="true"
        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-150 ${
          checked ? 'bg-[#162C22]' : 'bg-[#D8D0C0]'
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-[#FCFBF8] shadow-sm transition-transform duration-150 ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </span>
    </button>
  );
}
