import { type RefObject, useEffect, useRef } from 'react';

function isPointerInside(event: PointerEvent, element: Element): boolean {
  const rect = element.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0 &&
    event.clientX >= rect.left && event.clientX <= rect.right &&
    event.clientY >= rect.top && event.clientY <= rect.bottom;
}

/**
 * Fallback backdrop click-to-dismiss for native <dialog> elements where
 * declarative `closedby="any"` is not yet implemented (e.g. older Safari).
 */
export function useDialogLightDismiss(
  dialogRef: RefObject<HTMLDialogElement | null>,
  onDismiss: () => void,
  options: { enabled?: boolean; alwaysAttach?: boolean } = {},
): void {
  const { enabled = true, alwaysAttach = false } = options;
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !enabled) return;
    if (!alwaysAttach && typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype) {
      return;
    }

    const onPointerDown = (event: PointerEvent) => {
      pressedOutsideRef.current = !isPointerInside(event, dialog);
    };
    const onPointerUp = (event: PointerEvent) => {
      if (pressedOutsideRef.current && !isPointerInside(event, dialog)) {
        onDismiss();
      }
      pressedOutsideRef.current = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [dialogRef, onDismiss, enabled, alwaysAttach]);
}
