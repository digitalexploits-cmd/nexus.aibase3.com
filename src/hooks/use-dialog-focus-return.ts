import { useRef } from "react";

// Radix owns initial focus, containment, and Escape; controlled dialogs without
// DialogTrigger need to remember the external element for focus restoration.
export function useDialogFocusReturn(onMissingTrigger?: () => void) {
  const opener = useRef<HTMLElement | null>(null);
  return {
    onOpenAutoFocus: () => {
      const active = document.activeElement;
      opener.current = active instanceof HTMLElement && active !== document.body ? active : null;
    },
    onCloseAutoFocus: (event: Event) => {
      event.preventDefault();
      if (opener.current?.isConnected) opener.current.focus();
      else onMissingTrigger?.();
    },
  };
}