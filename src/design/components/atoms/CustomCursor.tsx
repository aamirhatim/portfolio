import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

const CLICKABLE_SELECTOR = [
  "a[href]",
  "button",
  '[role="button"]',
  '[role="link"]',
  '[role="tab"]',
  '[role="menuitem"]',
  '[role="menuitemradio"]',
  '[role="switch"]',
  "summary",
  "select",
  'input[type="checkbox"]',
  'input[type="radio"]',
  'input[type="submit"]',
  'input[type="button"]',
  'input[type="reset"]',
  'input[type="file"]',
  'input[type="range"]',
  "label[for]",
].join(",");

const TEXT_INPUT_SELECTOR = [
  'input[type="text"]',
  'input[type="email"]',
  'input[type="password"]',
  'input[type="search"]',
  'input[type="number"]',
  'input[type="url"]',
  'input[type="tel"]',
  "textarea",
  '[contenteditable="true"]',
].join(",");

export type CustomCursorSurface = "paper" | "accent";

export interface CustomCursorProps {
  /** Selector matching interactive elements that morph the ring into a precision dot. */
  clickableSelector?: string;
  /** Visual surface polarity; defaults to `"paper"`. */
  surface?: CustomCursorSurface;
}

/**
 * Viewport-fixed custom ring cursor that morphs into a compositor-scaled dot on interactive
 * controls while preserving native I-beam and not-allowed cursors on inputs and disabled controls.
 * Automatically disabled on coarse-pointer (touch) and forced-colors devices.
 */
export function CustomCursor({
  clickableSelector = CLICKABLE_SELECTOR,
  surface = "paper",
}: CustomCursorProps) {
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = cursorRef.current;
    if (!el || typeof window === "undefined") return;

    const coarseQuery = window.matchMedia("(pointer: coarse)");
    const forcedColorsQuery = window.matchMedia("(forced-colors: active)");
    if (coarseQuery.matches || forcedColorsQuery.matches) return;

    const root = document.documentElement;
    let isVisible = false;
    let isClickable = false;
    let isPressed = false;
    let lastState = "default";
    let lastVisible = "false";
    let lastSurface: CustomCursorSurface = surface;
    let lastX = -100;
    let lastY = -100;
    let rafId: number | null = null;

    const commitState = () => {
      const nextState = isPressed ? "pressed" : isClickable ? "clickable" : "default";
      if (nextState !== lastState) {
        lastState = nextState;
        el.dataset.state = nextState;
      }
      const nextVisible = isVisible ? "true" : "false";
      if (nextVisible !== lastVisible) {
        lastVisible = nextVisible;
        el.dataset.visible = nextVisible;
      }
    };

    const resolveSurface = (target: EventTarget | null): CustomCursorSurface => {
      if (target instanceof Element && target.closest('[data-cursor-surface="paper"]')) {
        return "paper";
      }
      return surface;
    };

    const commitSurface = (target: EventTarget | null) => {
      const nextSurface = resolveSurface(target);
      if (nextSurface !== lastSurface) {
        lastSurface = nextSurface;
        el.dataset.surface = nextSurface;
      }
    };

    const flushPosition = () => {
      rafId = null;
      el.style.transform = `translate3d(${lastX}px, ${lastY}px, 0)`;
    };

    const schedulePosition = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(flushPosition);
    };

    const isInteractiveTarget = (target: EventTarget | null): boolean => {
      if (!(target instanceof Element)) return false;
      if (target.closest(TEXT_INPUT_SELECTOR)) return false;
      const match = target.closest(clickableSelector);
      if (!match) return false;
      if (match.matches(":disabled, [aria-disabled='true']")) return false;
      return true;
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      lastX = event.clientX;
      lastY = event.clientY;
      isVisible = true;
      isClickable = isInteractiveTarget(event.target);
      commitSurface(event.target);
      commitState();
      schedulePosition();
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      lastX = event.clientX;
      lastY = event.clientY;
      isVisible = true;
      isClickable = isInteractiveTarget(event.target);
      isPressed = true;
      commitSurface(event.target);
      commitState();
      schedulePosition();
    };

    const handlePointerUp = () => {
      if (!isPressed) return;
      isPressed = false;
      commitState();
    };

    const handleLeave = () => {
      isVisible = false;
      isClickable = false;
      isPressed = false;
      commitState();
    };

    root.classList.add("ds-custom-cursor-active");
    el.dataset.surface = surface;
    commitState();

    // Promote cursor into the browser top layer via manual popover so it paints above
    // native <dialog> modals (showModal()) and their backdrops without blocking clicks.
    const supportsPopover = Object.hasOwn(HTMLElement.prototype, "popover");
    const promoteToTopLayer = () => {
      if (!supportsPopover || !el.isConnected) return;
      try {
        if (el.matches(":popover-open")) {
          el.hidePopover();
        }
        el.showPopover();
      } catch {
        // Ignore transient invalid-state errors during rapid DOM teardown
      }
    };

    if (supportsPopover) {
      el.setAttribute("popover", "manual");
      promoteToTopLayer();
    }

    // Re-promote the cursor whenever any native <dialog> opens so it moves above
    // the newly pushed modal in the top-layer stacking order.
    const dialogObserver = supportsPopover
      ? new MutationObserver((mutations) => {
          for (const mutation of mutations) {
            const target = mutation.target;
            if (target instanceof HTMLDialogElement && target.open && target.matches(":modal")) {
              promoteToTopLayer();
              break;
            }
          }
        })
      : null;

    dialogObserver?.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["open"],
      subtree: true,
    });

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("pointerup", handlePointerUp, { passive: true });
    window.addEventListener("pointercancel", handlePointerUp, { passive: true });
    document.addEventListener("pointerleave", handleLeave);
    window.addEventListener("blur", handleLeave);

    return () => {
      root.classList.remove("ds-custom-cursor-active");
      dialogObserver?.disconnect();
      if (supportsPopover) {
        try {
          if (el.isConnected && el.matches(":popover-open")) {
            el.hidePopover();
          }
        } catch {
          // Ignore teardown errors
        }
        el.removeAttribute("popover");
      }
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
      document.removeEventListener("pointerleave", handleLeave);
      window.removeEventListener("blur", handleLeave);
    };
  }, [clickableSelector, surface]);

  const cursorNode = (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className="ds-cursor"
      data-surface={surface}
      data-state="default"
      data-visible="false"
    >
      <div className="ds-cursor-dot" />
    </div>
  );

  // Portal to document.body so z-index: 10000 stays above portaled menus, dialogs, and drag overlays
  return typeof document !== "undefined" ? createPortal(cursorNode, document.body) : null;
}
