import { cloneElement, useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type FocusEvent, type PointerEvent, type ReactElement, type Ref, type RefObject } from 'react';
import { createPortal } from 'react-dom';

export type TooltipSide = 'top' | 'bottom' | 'left' | 'right';

type TriggerProps = {
  ref?: Ref<HTMLElement>;
  onPointerEnter?: (event: PointerEvent<HTMLElement>) => void;
  onPointerLeave?: (event: PointerEvent<HTMLElement>) => void;
  onPointerDown?: (event: PointerEvent<HTMLElement>) => void;
  onFocus?: (event: FocusEvent<HTMLElement>) => void;
  onBlur?: (event: FocusEvent<HTMLElement>) => void;
};

interface TooltipProps {
  /** Shown on mouse hover and keyboard focus. Keep the trigger's `aria-label` too: the tooltip is visual only. */
  label: string;
  side?: TooltipSide;
  /** A single element that accepts a ref and pointer/focus handlers (a `<button>` or `<a>`). */
  children: ReactElement<TriggerProps>;
}

const GAP = 6;
const VIEWPORT_MARGIN = 8;
const OPPOSITE: Record<TooltipSide, TooltipSide> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };

// Once one tooltip has been shown, moving straight to a neighbour shows the next one without the delay
const warm = { closedAt: 0 };
const WARM_WINDOW = 300;

function markClosed(): void {
  warm.closedAt = Date.now();
}

function isWarm(): boolean {
  return Date.now() - warm.closedAt < WARM_WINDOW;
}

interface TriggerHandlers {
  onHover: () => void;
  onKeyboardFocus: () => void;
  onLeave: () => void;
}

/**
 * Clones the trigger with our ref and handlers, chaining any it already has. A plain function, not
 * part of the component: React Compiler won't compile a component that reads a child's `ref` prop.
 */
function cloneTrigger(children: ReactElement<TriggerProps>, setTrigger: (node: HTMLElement | null) => void, handlers: TriggerHandlers) {
  const child = children.props;
  return cloneElement(children, {
    // The setter itself when the child has no ref: a stable callback ref, so React doesn't detach and
    // reattach it (two state updates) on every render
    ref: child.ref
      ? (node: HTMLElement | null) => {
          setTrigger(node);
          const childRef = child.ref;
          if (typeof childRef === 'function') childRef(node);
          else if (childRef) (childRef as RefObject<HTMLElement | null>).current = node;
        }
      : setTrigger,
    onPointerEnter: event => {
      child.onPointerEnter?.(event);
      if (event.pointerType === 'mouse') handlers.onHover();
    },
    onPointerLeave: event => {
      child.onPointerLeave?.(event);
      handlers.onLeave();
    },
    onPointerDown: event => {
      child.onPointerDown?.(event);
      handlers.onLeave();
    },
    onFocus: event => {
      child.onFocus?.(event);
      if (event.currentTarget.matches(':focus-visible')) handlers.onKeyboardFocus();
    },
    onBlur: event => {
      child.onBlur?.(event);
      handlers.onLeave();
    },
  });
}

export function place(
  trigger: DOMRect,
  tip: DOMRect,
  side: TooltipSide,
  vw = window.innerWidth,
  vh = window.innerHeight,
): { top: number; left: number; side: TooltipSide } {
  const fits = (s: TooltipSide) =>
    s === 'top' ? trigger.top - GAP - tip.height >= VIEWPORT_MARGIN
    : s === 'bottom' ? trigger.bottom + GAP + tip.height <= vh - VIEWPORT_MARGIN
    : s === 'left' ? trigger.left - GAP - tip.width >= VIEWPORT_MARGIN
    : trigger.right + GAP + tip.width <= vw - VIEWPORT_MARGIN;
  const finalSide = fits(side) || !fits(OPPOSITE[side]) ? side : OPPOSITE[side];

  let top: number;
  let left: number;
  if (finalSide === 'top' || finalSide === 'bottom') {
    top = finalSide === 'top' ? trigger.top - GAP - tip.height : trigger.bottom + GAP;
    left = trigger.left + trigger.width / 2 - tip.width / 2;
  } else {
    left = finalSide === 'left' ? trigger.left - GAP - tip.width : trigger.right + GAP;
    top = trigger.top + trigger.height / 2 - tip.height / 2;
  }
  // Slide along the edge to stay on screen
  left = Math.min(Math.max(left, VIEWPORT_MARGIN), vw - VIEWPORT_MARGIN - tip.width);
  top = Math.min(Math.max(top, VIEWPORT_MARGIN), vh - VIEWPORT_MARGIN - tip.height);
  return { top, left, side: finalSide };
}

/**
 * A small, dependency-free tooltip replacing native `title` on icon buttons: it shows on mouse hover
 * (after a short delay) and on keyboard focus, never on touch, and hides on press, blur, scroll or Escape.
 * It clones its child instead of wrapping it, so layout classes on the trigger keep working.
 */
export function Tooltip({ label, side = 'top', children }: TooltipProps) {
  // State, not a ref: the trigger element is handed to cloneTrigger during render
  const [triggerEl, setTriggerEl] = useState<HTMLElement | null>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  // The hover delay is CSS (animation-delay on .app-tooltip[data-delayed]), so there's no timer to
  // cancel: leaving before it elapses unmounts a tooltip that was never visible
  const [delayed, setDelayed] = useState(false);
  const [position, setPosition] = useState<{ top: number; left: number; side: TooltipSide } | null>(null);

  const show = (immediate: boolean) => {
    setDelayed(!immediate && !isWarm());
    setOpen(true);
  };
  const hide = () => {
    if (open) markClosed();
    setOpen(false);
  };

  // Measure after the tooltip mounts (hidden), then position it before paint
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new label (star toggled while shown) changes the width, so re-measure
  useLayoutEffect(() => {
    if (!open) {
      setPosition(null);
      return;
    }
    const tip = tipRef.current;
    if (!triggerEl || !tip) return;
    setPosition(place(triggerEl.getBoundingClientRect(), tip.getBoundingClientRect(), side));
  }, [open, side, label, triggerEl]);

  const dismiss = useEffectEvent(() => hide());
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && dismiss();
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', dismiss, true);
    window.addEventListener('resize', dismiss);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', dismiss, true);
      window.removeEventListener('resize', dismiss);
    };
  }, [open]);

  const trigger = cloneTrigger(children, setTriggerEl, {
    onHover: () => show(false),
    onKeyboardFocus: () => show(true),
    onLeave: hide,
  });

  return (
    <>
      {trigger}
      {open &&
        createPortal(
          <div
            ref={tipRef}
            aria-hidden="true"
            data-side={position?.side ?? side}
            data-delayed={delayed || undefined}
            className="app-tooltip pointer-events-none fixed z-[1000] max-w-60 rounded-md bg-neutral-900 px-2 py-1 text-xs leading-snug font-medium text-white shadow-lg dark:bg-neutral-100 dark:text-neutral-900"
            style={position ? { top: position.top, left: position.left } : { top: 0, left: 0, visibility: 'hidden' }}
          >
            {label}
          </div>,
          // An open popover (the menu) sits in the top layer above the whole page, so a tooltip
          // for something inside it has to render inside it to be seen
          triggerEl?.closest<HTMLElement>(':popover-open') ?? document.body,
        )}
    </>
  );
}
