import { addMonths, formatISO, isAfter, isBefore, parseISO } from 'date-fns';
import { create } from 'zustand';

import { detailLevelForDistance } from '@/lib/treeLayout';
import type {
  RenderQuality,
  TreeDetailLevel,
  TreePoint,
} from '@/types/tree';

export const PLAYBACK_SPEEDS = [0.5, 1, 2, 4] as const;
export type PlaybackSpeed = (typeof PLAYBACK_SPEEDS)[number];

interface TreeState {
  timelineStart: string;
  timelineEnd: string;
  currentDate: string;
  isPlaying: boolean;
  playbackSpeed: PlaybackSpeed;
  quality: RenderQuality;
  detailLevel: TreeDetailLevel;
  cameraDistance: number;
  cameraFocus: TreePoint;
  cameraResetToken: number;
  setTimelineBounds: (start: string, end: string) => void;
  setCurrentDate: (date: string) => void;
  setPlaying: (playing: boolean) => void;
  togglePlaying: () => void;
  setPlaybackSpeed: (speed: PlaybackSpeed) => void;
  stepMonth: (direction: -1 | 1) => void;
  advancePlayback: () => void;
  setQuality: (quality: RenderQuality) => void;
  setCameraView: (distance: number, focus: TreePoint) => void;
  requestCameraReset: () => void;
}

function clampIsoDate(value: string, start: string, end: string): string {
  const parsed = parseISO(value);
  const startDate = parseISO(start);
  const endDate = parseISO(end);
  if (Number.isNaN(parsed.getTime())) return end;
  if (isBefore(parsed, startDate)) return start;
  if (isAfter(parsed, endDate)) return end;
  return value;
}

function toDateOnly(date: Date): string {
  return formatISO(date, { representation: 'date' });
}

export const useTreeStore = create<TreeState>((set) => ({
  timelineStart: '2023-03-01',
  timelineEnd: '2025-05-18',
  currentDate: '2025-05-18',
  isPlaying: false,
  playbackSpeed: 1,
  quality: 'high',
  detailLevel: 'overview',
  cameraDistance: 112,
  cameraFocus: [0, 0, 17],
  cameraResetToken: 0,

  setTimelineBounds: (timelineStart, timelineEnd) =>
    set((state) => {
      // 用户仍停留在旧数据的“最新”位置时，新数据到达后也跟随到新终点；
      // 如果用户主动回看历史，则保留当前回看位置。
      const wasAtLatest = state.currentDate === state.timelineEnd;
      return {
        timelineStart,
        timelineEnd,
        currentDate: wasAtLatest
          ? timelineEnd
          : clampIsoDate(state.currentDate, timelineStart, timelineEnd),
      };
    }),
  setCurrentDate: (date) =>
    set((state) => ({
      currentDate: clampIsoDate(date, state.timelineStart, state.timelineEnd),
      isPlaying: isAfter(parseISO(date), parseISO(state.timelineEnd))
        ? false
        : state.isPlaying,
    })),
  setPlaying: (isPlaying) => set({ isPlaying }),
  togglePlaying: () =>
    set((state) => {
      const atEnd = !isBefore(
        parseISO(state.currentDate),
        parseISO(state.timelineEnd),
      );
      return {
        isPlaying: !state.isPlaying,
        currentDate:
          !state.isPlaying && atEnd ? state.timelineStart : state.currentDate,
      };
    }),
  setPlaybackSpeed: (playbackSpeed) => set({ playbackSpeed }),
  stepMonth: (direction) =>
    set((state) => {
      const next = toDateOnly(addMonths(parseISO(state.currentDate), direction));
      return {
        currentDate: clampIsoDate(
          next,
          state.timelineStart,
          state.timelineEnd,
        ),
        isPlaying: false,
      };
    }),
  advancePlayback: () =>
    set((state) => {
      const next = addMonths(parseISO(state.currentDate), 1);
      const end = parseISO(state.timelineEnd);
      if (!isBefore(next, end)) {
        return { currentDate: state.timelineEnd, isPlaying: false };
      }
      return { currentDate: toDateOnly(next) };
    }),
  setQuality: (quality) => set({ quality }),
  setCameraView: (cameraDistance, cameraFocus) =>
    set((state) => {
      const detailLevel = detailLevelForDistance(
        cameraDistance,
        state.detailLevel,
      );
      const focusMoved =
        (cameraFocus[0] - state.cameraFocus[0]) ** 2 +
          (cameraFocus[1] - state.cameraFocus[1]) ** 2 +
          (cameraFocus[2] - state.cameraFocus[2]) ** 2 >
        4;
      const distanceMoved =
        Math.abs(cameraDistance - state.cameraDistance) > 1.5;
      if (
        detailLevel === state.detailLevel &&
        !focusMoved &&
        !distanceMoved
      ) {
        return state;
      }
      return {
        detailLevel,
        cameraDistance,
        cameraFocus: focusMoved
          ? ([...cameraFocus] as TreePoint)
          : state.cameraFocus,
      };
    }),
  requestCameraReset: () =>
    set((state) => ({ cameraResetToken: state.cameraResetToken + 1 })),
}));
