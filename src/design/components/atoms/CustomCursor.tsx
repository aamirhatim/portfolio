import { useEffect, useRef } from "react";

const CLICKABLE_SELECTOR = [
  "a[href]",
  "button:not(:disabled)",
  '[role="button"]:not([aria-disabled="true"])',
  '[role="tab"]',
  '[role="switch"]',
  "select:not(:disabled)",
  "summary",
  "label",
  'input[type="checkbox"]:not(:disabled)',
  'input[type="radio"]:not(:disabled)',
  '[data-cursor="clickable"]',
].join(", ");

export type CustomCursorSurface = "paper" | "accent";

export interface CustomCursorProps {
  /** Override clickable CSS selector if custom interactive elements are added. */
  clickableSelector?: string;
  /** Surface contrast theme ('paper' default; 'accent' for #DE473C red canvases). */
  surface?: CustomCursorSurface;
}

/**
 * Precision custom pointer for fine-pointer devices: renders a larger transparent-center ring
 * that shrinks into a small filled vermilion dot over clickable elements.
 */
export function CustomCursor({
  clickableSelector = CLICKABLE_SELECTOR,
  surface = "paper",
}: CustomCursorProps) {
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = cursorRef.current;
    if (!el || typeof window === "undefined") return;

    const pointerQuery = window.matchMedia("(pointer: fine)");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    let isEnabled = pointerQuery.matches;
    let rafId: number | null = null;
    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;
    let isVisible = false;
    let isClickable = false;
    let isPressed = false;

    const syncCursorClass = () => {
      document.documentElement.classList.toggle(
        "ds-custom-cursor-active",
        isEnabled
      );
      if (!isEnabled) {
        el.dataset.visible = "false";
      }
    };

    const syncState = () => {
      el.dataset.state = isPressed
        ? "pressed"
        : isClickable
          ? "clickable"
          : "default";
    };

    const renderFrame = () => {
      rafId = null;
      if (!isEnabled) return;

      if (motionQuery.matches || !isVisible) {
        currentX = targetX;
        currentY = targetY;
      } else {
        currentX += (targetX - currentX) * 0.34;
        currentY += (targetY - currentY) * 0.34;
      }

      el.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;

      const dx = Math.abs(targetX - currentX);
      const dy = Math.abs(targetY - currentY);
      if (dx > 0.1 || dy > 0.1) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        currentX = targetX;
        currentY = targetY;
        el.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
      }
    };

    const scheduleFrame = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const updateClickableFromTarget = (target: EventTarget | null) => {
      if (!(target instanceof Element)) {
        isClickable = false;
      } else {
        isClickable = Boolean(target.closest(clickableSelector));
      }
      syncState();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isEnabled || e.pointerType === "touch") return;

      targetX = e.clientX;
      targetY = e.clientY;

      if (!isVisible) {
        isVisible = true;
        currentX = targetX;
        currentY = targetY;
        el.dataset.visible = "true";
      }

      updateClickableFromTarget(e.target);
      scheduleFrame();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!isEnabled || e.pointerType === "touch") return;
      isPressed = true;
      updateClickableFromTarget(e.target);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isEnabled || e.pointerType === "touch") return;
      isPressed = false;
      updateClickableFromTarget(e.target);
    };

    const hideCursor = () => {
      isVisible = false;
      isPressed = false;
      el.dataset.visible = "false";
      syncState();
    };

    const onPointerTypeChange = (e: MediaQueryListEvent) => {
      isEnabled = e.matches;
      syncCursorClass();
    };

    syncCursorClass();
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    document.addEventListener("mouseleave", hideCursor);
    window.addEventListener("blur", hideCursor);
    pointerQuery.addEventListener("change", onPointerTypeChange);

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      document.documentElement.classList.remove("ds-custom-cursor-active");
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      document.removeEventListener("mouseleave", hideCursor);
      window.removeEventListener("blur", hideCursor);
      pointerQuery.removeEventListener("change", onPointerTypeChange);
    };
  }, [clickableSelector]);

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className="ds-cursor"
      data-visible="false"
      data-state="default"
      data-surface={surface}
    >
      <div className="ds-cursor-dot" />
    </div>
  );
}
