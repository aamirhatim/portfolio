import { PointerEvent as ReactPointerEvent, useCallback, useEffect, useRef, useState } from "react";

export interface ActiveDragState {
  id: string;
  bucketKey: string;
  left: number;
  width: number;
  height: number;
  initialTop: number;
  pointerOffsetY: number;
}

export interface UseDragReorderOptions {
  enabled: boolean;
  isBusy: boolean;
  activeBucketKey: string;
  activeIds: string[];
  onCommitOrder: (bucketKey: string, nextIds: string[]) => void;
  onKeyboardReorder?: (docId: string, newIndex: number) => void;
}

/**
 * Pointer-based vertical drag-and-drop reorder hook with a floating cursor overlay,
 * live placeholder slot calculation (no gap dead-zones), `rAF` edge auto-scroll,
 * `scroll`/`blur`/`Escape` resilience, and keyboard arrow-key reordering.
 */
export function useDragReorder({
  enabled,
  isBusy,
  activeBucketKey,
  activeIds,
  onCommitOrder,
  onKeyboardReorder,
}: UseDragReorderOptions) {
  const [dragState, setDragState] = useState<ActiveDragState | null>(null);
  const [dragPreviewIds, setDragPreviewIds] = useState<string[] | null>(null);
  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const dragOverlayRef = useRef<HTMLDivElement | null>(null);
  const dragPreviewIdsRef = useRef<string[] | null>(null);
  const lastPointerYRef = useRef<number>(0);

  // Keep commit callback in a ref so the active drag effect never re-subscribes mid-drag
  const onCommitOrderRef = useRef(onCommitOrder);
  useEffect(() => {
    onCommitOrderRef.current = onCommitOrder;
  }, [onCommitOrder]);

  const handleDragHandlePointerDown = useCallback(
    (docId: string, event: ReactPointerEvent<HTMLButtonElement>) => {
      if (!enabled || isBusy) return;
      const rowEl = event.currentTarget.closest("[data-doc-id]") as HTMLElement | null;
      if (!rowEl) return;

      event.preventDefault();
      const rowRect = rowEl.getBoundingClientRect();
      const headerEl = rowEl.firstElementChild as HTMLElement | null;
      const compactHeight = headerEl ? headerEl.getBoundingClientRect().height : rowRect.height;

      lastPointerYRef.current = event.clientY;
      dragPreviewIdsRef.current = activeIds;
      setDragPreviewIds(activeIds);
      setDragState({
        id: docId,
        bucketKey: activeBucketKey,
        left: rowRect.left,
        width: rowRect.width,
        height: compactHeight,
        initialTop: rowRect.top,
        pointerOffsetY: Math.min(event.clientY - rowRect.top, compactHeight / 2),
      });
    },
    [activeBucketKey, activeIds, enabled, isBusy]
  );

  useEffect(() => {
    if (!dragState) return undefined;

    let rafId = 0;

    const updateOverlayAndSlot = (clientY: number) => {
      const overlay = dragOverlayRef.current;
      if (overlay) {
        const deltaY = clientY - dragState.pointerOffsetY - dragState.initialTop;
        overlay.style.transform = `translate3d(0, ${deltaY}px, 0)`;
      }

      const container = listContainerRef.current;
      const currentIds = dragPreviewIdsRef.current;
      if (!container || !currentIds) return;

      const dragCenterY = clientY - dragState.pointerOffsetY + dragState.height / 2;
      const nonDraggedEls = Array.from(
        container.querySelectorAll<HTMLElement>("[data-doc-id]")
      ).filter((el) => el.dataset.docId !== dragState.id);

      let insertIndex = 0;
      for (const el of nonDraggedEls) {
        const rect = el.getBoundingClientRect();
        if (dragCenterY > rect.top + rect.height / 2) {
          insertIndex += 1;
        }
      }

      const currentIndex = currentIds.indexOf(dragState.id);
      if (currentIndex === -1 || currentIndex === insertIndex) return;

      const nextIds = [...currentIds];
      nextIds.splice(currentIndex, 1);
      nextIds.splice(insertIndex, 0, dragState.id);
      dragPreviewIdsRef.current = nextIds;
      setDragPreviewIds(nextIds);
    };

    const tickAutoScroll = () => {
      const pointerY = lastPointerYRef.current;
      const edgeThreshold = 72;
      let scrollDelta = 0;
      if (pointerY < edgeThreshold) {
        scrollDelta = -Math.ceil(((edgeThreshold - pointerY) / edgeThreshold) * 14);
      } else if (pointerY > window.innerHeight - edgeThreshold) {
        const dist = pointerY - (window.innerHeight - edgeThreshold);
        scrollDelta = Math.ceil((dist / edgeThreshold) * 14);
      }
      if (scrollDelta !== 0) {
        window.scrollBy({ top: scrollDelta });
        updateOverlayAndSlot(pointerY);
      }
      rafId = window.requestAnimationFrame(tickAutoScroll);
    };

    const clearDrag = () => {
      dragPreviewIdsRef.current = null;
      setDragPreviewIds(null);
      setDragState(null);
    };

    const handlePointerMove = (event: PointerEvent) => {
      lastPointerYRef.current = event.clientY;
      updateOverlayAndSlot(event.clientY);
    };

    const handleScroll = () => {
      updateOverlayAndSlot(lastPointerYRef.current);
    };

    const handlePointerUp = () => {
      const finalIds = dragPreviewIdsRef.current;
      if (finalIds) {
        onCommitOrderRef.current(dragState.bucketKey, finalIds);
      }
      clearDrag();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        clearDrag();
      }
    };

    const prevUserSelect = document.body.style.userSelect;
    const prevCursor = document.body.style.cursor;
    document.body.style.userSelect = "none";
    document.body.style.cursor = "grabbing";

    // Sync initial overlay transform immediately on drag start
    updateOverlayAndSlot(lastPointerYRef.current);
    rafId = window.requestAnimationFrame(tickAutoScroll);

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", clearDrag);
    window.addEventListener("blur", clearDrag);
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.body.style.userSelect = prevUserSelect;
      document.body.style.cursor = prevCursor;
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", clearDrag);
      window.removeEventListener("blur", clearDrag);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [dragState]);

  const handleKeyboardMove = useCallback(
    (docId: string, direction: -1 | 1) => {
      if (!enabled || isBusy) return;
      const fromIndex = activeIds.indexOf(docId);
      const targetIndex = fromIndex + direction;
      if (fromIndex < 0 || targetIndex < 0 || targetIndex >= activeIds.length) return;

      const nextIds = [...activeIds];
      [nextIds[fromIndex], nextIds[targetIndex]] = [nextIds[targetIndex], nextIds[fromIndex]];
      onCommitOrderRef.current(activeBucketKey, nextIds);
      onKeyboardReorder?.(docId, targetIndex);
    },
    [activeBucketKey, activeIds, enabled, isBusy, onKeyboardReorder]
  );

  return {
    dragState,
    dragPreviewIds,
    listContainerRef,
    dragOverlayRef,
    handleDragHandlePointerDown,
    handleKeyboardMove,
  };
}
