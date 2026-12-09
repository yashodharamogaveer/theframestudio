import type { ReactNode } from 'react';
import { Button } from './Button';

interface CardProps {
  children: ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const padClasses = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
};

export function Card({ children, className = '', padding = 'md' }: CardProps) {
  return (
    <div className={`bg-[#FCFBF8] border border-[#E4DED1] rounded-2xl ${padClasses[padding]} ${className}`}>
      {children}
    </div>
  );
}

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon, title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="py-12 px-6 text-center rounded-2xl border border-dashed border-[#D8D0C0] bg-[#FCFBF8]">
      <div className="w-12 h-12 rounded-2xl bg-[#EFE9DC] text-[#162C22] flex items-center justify-center mx-auto mb-4">
        {icon}
      </div>
      <h3 className="text-lg font-semibold text-[#16221B]">{title}</h3>
      <p className="text-sm text-[#5E5B52] max-w-md mx-auto mt-1.5 leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <div className="mt-5">
          <Button onClick={onAction}>{actionLabel}</Button>
        </div>
      )}
    </div>
  );
}

export function SkeletonRows({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading records">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="h-16 rounded-xl bg-[#EFE9DC]/70 border border-[#E4DED1] animate-pulse"
        />
      ))}
    </div>
  );
}
