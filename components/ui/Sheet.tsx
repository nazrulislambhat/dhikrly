'use client';

import { useEffect, useRef, type ReactNode } from 'react';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
}

/** Bottom sheet on phones, centred panel on desktop. Escape and the scrim close it. */
export function Sheet({ open, onClose, label, children }: SheetProps) {
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    panel.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center md:items-center">
      <button type="button" aria-label="Close" className="absolute inset-0 bg-[var(--scrim)]" onClick={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className="relative max-h-[88dvh] w-full overflow-y-auto rounded-t-[28px] bg-bg px-[22px] pt-3 pb-[max(24px,env(safe-area-inset-bottom))] outline-none md:max-w-[560px] md:rounded-[24px] md:pt-6"
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-ink-3 md:hidden" aria-hidden="true" />
        {children}
      </div>
    </div>
  );
}
