import { useEffect, useRef } from 'react';

/**
 * Ensures any open modal/dialog can ALWAYS be closed on mobile & desktop via:
 * 1) Browser Back button / iOS Safari swipe-back (`popstate`)
 * 2) Escape key (`keydown`)
 * Also locks background page scroll while the modal is open.
 */
export function useModalBackClose(isOpen, onClose) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    let closedViaPopState = false;
    const modalToken = `ft-modal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    try {
      const currentState = window.history.state && typeof window.history.state === 'object'
        ? window.history.state
        : {};
      window.history.pushState({ ...currentState, __fundtrackModal: modalToken }, '');
    } catch {
      // Ignore history push errors in restricted environments
    }

    const handlePopState = () => {
      closedViaPopState = true;
      if (typeof onCloseRef.current === 'function') {
        onCloseRef.current();
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && typeof onCloseRef.current === 'function') {
        onCloseRef.current();
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('keydown', handleKeyDown);

      if (!closedViaPopState) {
        try {
          if (window.history.state && window.history.state.__fundtrackModal === modalToken) {
            window.history.back();
          }
        } catch {
          // Ignore
        }
      }
    };
  }, [isOpen]);
}
