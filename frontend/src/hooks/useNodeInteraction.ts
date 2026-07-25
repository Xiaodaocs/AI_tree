'use client';

import { useCallback, useEffect } from 'react';

import { useUIStore } from '@/store/uiStore';

export function useNodeInteraction(eventId: string) {
  // 直接订阅布尔派生值：其他节点发生 hover/selection 时，不会让全部
  // BranchNode 一起重渲染。
  const hovered = useUIStore(
    (state) => state.hoveredEventId === eventId,
  );
  const selected = useUIStore(
    (state) => state.selectedEventId === eventId,
  );
  const setHoveredEventId = useUIStore((state) => state.setHoveredEventId);
  const setSelectedEventId = useUIStore((state) => state.setSelectedEventId);

  const onPointerEnter = useCallback(() => {
    setHoveredEventId(eventId);
  }, [eventId, setHoveredEventId]);

  const onPointerLeave = useCallback(() => {
    setHoveredEventId(null);
  }, [setHoveredEventId]);

  const onSelect = useCallback(() => {
    setSelectedEventId(eventId);
  }, [eventId, setSelectedEventId]);

  useEffect(() => {
    if (!hovered) return;
    document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hovered]);

  useEffect(
    () => () => {
      // 相机 LOD 或筛选会直接卸载叶节点，此时 R3F 不一定补发 pointerout。
      // 只清理自己的 hover，避免覆盖刚进入的另一个节点。
      const state = useUIStore.getState();
      if (state.hoveredEventId === eventId) {
        state.setHoveredEventId(null);
      }
    },
    [eventId],
  );

  return { hovered, selected, onPointerEnter, onPointerLeave, onSelect };
}
