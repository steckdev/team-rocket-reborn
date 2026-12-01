import React, { useEffect, useRef } from 'react';

interface ModalDialogProps {
  ariaLabelledBy?: string;
  ariaLabel?: string;
  onClose: () => void;
  allowBackdropDismiss?: boolean;
  maxWidth?: string;
  children: React.ReactNode;
}

/**
 * Native <dialog> modal wrapper using showModal() for top-layer promotion,
 * built-in focus trapping, Esc/back-gesture dismissal, and CSS overscroll containment.
 */
export default function ModalDialog({
  ariaLabelledBy,
  ariaLabel,
  onClose,
  allowBackdropDismiss = true,
  maxWidth = '500px',
  children
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef<boolean>(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!dialog.open) {
      dialog.showModal();
    }

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };

    dialog.addEventListener('close', handleClose);
    return () => {
      dialog.removeEventListener('close', handleClose);
    };
  }, [onClose]);

  const isOutside = (e: React.PointerEvent<HTMLDialogElement>, dialog: HTMLDialogElement) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  return (
    <dialog
      ref={dialogRef}
      className="rocket-dialog"
      aria-labelledby={ariaLabelledBy}
      aria-label={!ariaLabelledBy ? ariaLabel : undefined}
      {...(allowBackdropDismiss ? ({ closedby: 'any' } as Record<string, string>) : ({ closedby: 'closerequest' } as Record<string, string>))}
      style={{ maxWidth }}
      onPointerDown={(e) => {
        if (!allowBackdropDismiss || !dialogRef.current) return;
        pressedOutsideRef.current = isOutside(e, dialogRef.current);
      }}
      onPointerUp={(e) => {
        if (!allowBackdropDismiss || !dialogRef.current) return;
        if (pressedOutsideRef.current && isOutside(e, dialogRef.current)) {
          dialogRef.current.close();
        }
        pressedOutsideRef.current = false;
      }}
    >
      {children}
    </dialog>
  );
}
