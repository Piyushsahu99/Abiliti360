import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

// A closed disclosure can still report client rects for its child links.
// Exclude those links from the modal's sequential focus boundary.
function tabStops(dialog: HTMLDialogElement) {
  return Array.from(
    dialog.querySelectorAll<HTMLElement>(
      "a[href], button, input, select, textarea, summary, [tabindex], [contenteditable=true]",
    ),
  )
    .filter((element) => {
      if (
        element.tabIndex < 0 ||
        element.matches(":disabled") ||
        element.closest("[hidden], [inert]") ||
        !element.getClientRects().length ||
        getComputedStyle(element).visibility !== "visible"
      ) return false;
      for (
        let parent = element.parentElement;
        parent && parent !== dialog;
        parent = parent.parentElement
      ) {
        if (parent instanceof HTMLDetailsElement && !parent.open) {
          const summary = Array.from(parent.children).find(
            (child) => child.tagName === "SUMMARY",
          );
          if (!summary?.contains(element)) return false;
        }
      }
      return true;
    })
    .sort((a, b) =>
      (a.tabIndex || Number.MAX_SAFE_INTEGER) -
      (b.tabIndex || Number.MAX_SAFE_INTEGER),
    );
}

export function Dialog({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const titleId = useId();
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onKeyDown={(event) => {
        // Chromium search inputs consume the first Escape to clear their value.
        // A modal must instead close on Escape, including from its search field.
        if (event.key === "Escape" && !event.defaultPrevented && !event.nativeEvent.isComposing) {
          event.preventDefault();
          close();
        } else if (
          event.key === "Tab" &&
          !event.defaultPrevented &&
          !event.altKey && !event.ctrlKey && !event.metaKey
        ) {
          const dialog = event.currentTarget;
          const stops = tabStops(dialog);
          const first = stops[0], last = stops.at(-1);
          const active = document.activeElement;
          if (!first || !last) {
            event.preventDefault();
            dialog.focus();
          } else if (active === dialog || !dialog.contains(active)) {
            event.preventDefault();
            (event.shiftKey ? last : first).focus();
          } else if (event.shiftKey ? active === first : active === last) {
            event.preventDefault();
            (event.shiftKey ? last : first).focus();
          }
        }
      }}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id={titleId}>{title}</h2>
        <button type="button" aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
