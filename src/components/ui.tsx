import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { X } from 'lucide-react';

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const INTERACTIVE = 'button, a, input, select, textarea, label';

/** Панель-шит: снизу на телефоне (закрывается свайпом вниз за шапку), по центру на десктопе. Esc, клик по фону, ловушка фокуса. */
export function Modal({ open, onClose, title, subtitle, children }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const titleId = useRef(`modal-${Math.random().toString(36).slice(2, 8)}`);

  // Свайп вниз для закрытия на телефоне
  const dragRef = useRef<{ pointerId: number; startY: number; startTime: number } | null>(null);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [moved, setMoved] = useState(false);

  useEffect(() => {
    if (open) return;
    dragRef.current = null;
    setDragY(0);
    setDragging(false);
    setMoved(false);
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;

    restoreRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const panel = panelRef.current;
    const first = panel?.querySelector<HTMLElement>('[data-autofocus]') ?? panel?.querySelector<HTMLElement>(FOCUSABLE);
    window.setTimeout(() => (first ?? panel)?.focus({ preventScroll: true }), 0);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement,
      );
      if (items.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const firstEl = items[0];
      const lastEl = items[items.length - 1];
      if (event.shiftKey && document.activeElement === firstEl) {
        event.preventDefault();
        lastEl.focus();
      } else if (!event.shiftKey && document.activeElement === lastEl) {
        event.preventDefault();
        firstEl.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      restoreRef.current?.focus({ preventScroll: true });
    };
  }, [open, onClose]);

  if (!open) return null;

  const onDragPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') return;
    if (window.matchMedia('(min-width: 640px)').matches) return;
    if ((event.target as HTMLElement).closest(INTERACTIVE)) return;
    dragRef.current = { pointerId: event.pointerId, startY: event.clientY, startTime: performance.now() };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onDragPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dy = Math.max(0, event.clientY - drag.startY);
    if (dy <= 0) return;
    setMoved(true);
    setDragging(true);
    setDragY(dy);
  };

  const finishDrag = (event: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    const dy = Math.max(0, event.clientY - drag.startY);
    const elapsed = Math.max(1, performance.now() - drag.startTime);
    const velocity = dy / elapsed; // px/ms
    if (!cancelled && (dy > 96 || (dy > 28 && velocity > 0.55))) {
      onClose();
      return;
    }
    setDragging(false);
    setDragY(0);
  };

  const panelStyle: CSSProperties = moved
    ? {
        transform: `translateY(${dragY}px)`,
        transition: dragging ? 'none' : 'transform 200ms var(--ease-out)',
      }
    : {};

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby={titleId.current}>
      <div
        className="animate-fade absolute inset-0"
        style={{
          background: 'var(--scrim)',
          opacity: moved ? Math.max(0.3, 1 - dragY / 420) : 1,
          WebkitBackdropFilter: 'blur(40px)',
          backdropFilter: 'blur(40px)',
        }}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        style={panelStyle}
        className={cn(
          'glass-panel relative flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-b-none rounded-t-[var(--r-lg)] outline-none sm:max-w-[540px] sm:rounded-b-[var(--r-lg)]',
          !moved && 'sheet-anim',
        )}
      >
        <div
          className="modal-drag-zone shrink-0 select-none"
          onPointerDown={onDragPointerDown}
          onPointerMove={onDragPointerMove}
          onPointerUp={(event) => finishDrag(event, false)}
          onPointerCancel={(event) => finishDrag(event, true)}
        >
          <div className="flex justify-center pb-1 pt-2.5 sm:hidden" aria-hidden="true">
            <span className="h-1.5 w-10 rounded-full bg-[var(--muted)] opacity-40" />
          </div>
          <div className="flex items-start justify-between gap-4 px-5 pb-4 pt-3 sm:px-6 sm:pb-4 sm:pt-6">
            <div className="min-w-0">
              <h2 id={titleId.current} className="h2 text-wrap-balance">
                {title}
              </h2>
              {subtitle ? <p className="caption mt-1">{subtitle}</p> : null}
            </div>
            <button type="button" className="icon-btn icon-btn-plain -mr-2 -mt-1" onClick={onClose} aria-label="Закрыть">
              <X size={20} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(24px,env(safe-area-inset-bottom))] sm:px-6">{children}</div>
      </div>
    </div>
  );
}

interface SwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}

export function Switch({ checked, onChange, label }: SwitchProps) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className="switch" onClick={() => onChange(!checked)}>
      <span className="switch-thumb" aria-hidden="true" />
    </button>
  );
}

interface SegmentedProps<T extends string> {
  value: T;
  onChange: (next: T) => void;
  options: Array<{ value: T; label: string }>;
  label: string;
}

export function Segmented<T extends string>({ value, onChange, options, label }: SegmentedProps<T>) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Ring({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="var(--line)" strokeWidth="2.5" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="var(--text)" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
