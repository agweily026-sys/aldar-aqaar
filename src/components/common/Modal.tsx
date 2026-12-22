import React, {useEffect} from 'react';
import {X} from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'md' | 'lg' | 'xl' | 'print';
  footer?: React.ReactNode;
  children: React.ReactNode;
  isPrintable?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<ModalProps['size']>, string> = {
  md: 'max-w-xl',
  lg: 'max-w-3xl',
  xl: 'max-w-5xl',
  print: 'max-w-4xl',
};

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  size = 'lg',
  footer,
  children,
  isPrintable = false,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 ${
        isPrintable ? 'print-only-root' : 'no-print'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="fixed inset-0 bg-[#0f172a]/45 backdrop-blur-[2px] no-print"
        onClick={onClose}
      />
      <div
        className={`relative z-10 w-full ${SIZE_CLASSES[size]} max-h-[90vh] flex flex-col rounded-xl bg-[var(--brand-surface)] border border-[var(--brand-border)] shadow-xl overflow-hidden ${
          isPrintable ? 'print:max-h-none print:shadow-none print:border-0 print:rounded-none print:overflow-visible' : ''
        }`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[var(--brand-border-subtle)] no-print">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-[var(--brand-ink)] truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-[var(--brand-muted)] mt-0.5 truncate">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--brand-muted)] hover:text-[var(--brand-ink)] hover:bg-[var(--brand-surface-muted)] transition-colors shrink-0"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div
          className={`flex-1 overflow-y-auto px-6 py-5 ${
            isPrintable ? 'print:overflow-visible print:p-0' : ''
          }`}
        >
          {children}
        </div>

        {footer && (
          <div className="px-6 py-4 border-t border-[var(--brand-border-subtle)] bg-[var(--brand-canvas)]/70 flex items-center justify-end gap-3 no-print">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
