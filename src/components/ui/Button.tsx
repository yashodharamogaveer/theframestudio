import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'gold' | 'danger' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
  children?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[#162C22] text-[#FCFBF8] hover:bg-[#1E3A2F] active:bg-[#0F1F18] border border-[#162C22]',
  secondary:
    'bg-[#EFE9DC] text-[#16221B] hover:bg-[#E4DED1] border border-[#DFD5C8]',
  outline:
    'bg-[#FCFBF8] text-[#16221B] hover:bg-[#F7F4ED] border border-[#D8D0C0]',
  gold:
    'bg-[#B8974F] text-[#FCFBF8] hover:bg-[#9E7E38] border border-[#B8974F]',
  danger:
    'bg-[#9E2A2B] text-[#FCFBF8] hover:bg-[#7F1D1D] border border-[#9E2A2B]',
  ghost:
    'bg-transparent text-[#5E5B52] hover:text-[#16221B] hover:bg-[#EFE9DC] border border-transparent',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-[40px] px-3.5 py-2 text-xs',
  md: 'min-h-[44px] px-4 py-2.5 text-sm',
  lg: 'min-h-[48px] px-6 py-3 text-sm',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  children,
  className = '',
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium whitespace-nowrap shrink-0 transition-colors duration-150 disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : icon}
      {children && <span>{children}</span>}
    </button>
  );
}
