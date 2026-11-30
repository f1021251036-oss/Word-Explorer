import { useEffect, useId, useRef, type ReactNode } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { useT } from '../i18n/strings';
import { DIALOG_TRANSITION } from '../utils/motionPresets';
import { CloseIcon } from './ExpeditionIcons';

interface AccessibleDialogProps {
  open?: boolean;
  onClose: () => void;
  title?: string;
  labelledBy?: string;
  children: ReactNode;
  maxWidthPx?: number;
  solidBackdrop?: boolean;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function AccessibleDialog({
  open = true,
  onClose,
  title,
  labelledBy,
  children,
  maxWidthPx = 520,
  solidBackdrop = false,
}: AccessibleDialogProps) {
  const { t } = useT();
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const autoTitleId = useId();
  const resolvedLabelledBy = labelledBy ?? (title ? autoTitleId : undefined);

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;

    const panel = panelRef.current;
    const focusTimer = window.setTimeout(() => {
      if (!panel) return;
      const focusables = panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      if (focusables.length > 0) {
        focusables[0].focus({ preventScroll: true });
      } else {
        panel.focus({ preventScroll: true });
      }
    }, 10);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key === 'Tab' && panel) {
        const focusables = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (event.shiftKey) {
          if (active === first || !panel.contains(active)) {
            event.preventDefault();
            last.focus({ preventScroll: true });
          }
        } else if (active === last || !panel.contains(active)) {
          event.preventDefault();
          first.focus({ preventScroll: true });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      const prevEl = previousFocusRef.current;
      previousFocusRef.current = null;
      if (prevEl && typeof prevEl.focus === 'function') {
        prevEl.focus({ preventScroll: true });
      }
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <m.div
          key="accessible-dialog-backdrop"
          className={`dialog-backdrop ${solidBackdrop ? 'dialog-backdrop--solid' : ''}`}
          role="presentation"
          data-lenis-prevent=""
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={DIALOG_TRANSITION}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <m.div
            ref={panelRef}
            className="dialog-panel"
            style={{ maxWidth: `${maxWidthPx}px` }}
            role="dialog"
            aria-modal="true"
            aria-labelledby={resolvedLabelledBy}
            tabIndex={-1}
            data-lenis-prevent=""
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={DIALOG_TRANSITION}
          >
            {title && (
              <div className="dialog-header">
                <h2 id={resolvedLabelledBy} className="dialog-title">
                  {title}
                </h2>
                <button
                  type="button"
                  className="dialog-close-btn"
                  aria-label={t('common.dialogCloseAria')}
                  onClick={onClose}
                >
                  <CloseIcon size={18} />
                </button>
              </div>
            )}
            {children}
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
