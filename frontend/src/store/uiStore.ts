import { create } from 'zustand';

import { EMPTY_FILTERS, type FilterState } from '@/types/filter';
import type {
  Architecture,
  CoreTech,
  Country,
  OpenSource,
  Trunk,
} from '@/types/event';

interface UIState {
  filters: FilterState;
  labelsVisible: boolean;
  sidebarOpen: boolean;
  hoveredEventId: string | null;
  selectedEventId: string | null;
  maxNodes: number; // 0 means no limit
  setFilters: (filters: FilterState) => void;
  toggleTrunk: (value: Trunk) => void;
  toggleOpenSource: (value: OpenSource) => void;
  toggleCountry: (value: Country) => void;
  toggleArchitecture: (value: Architecture) => void;
  toggleCoreTech: (value: CoreTech) => void;
  resetFilters: () => void;
  toggleLabels: () => void;
  setSidebarOpen: (open: boolean) => void;
  setHoveredEventId: (id: string | null) => void;
  setSelectedEventId: (id: string | null) => void;
  setMaxNodes: (max: number) => void;
}

function toggleArrayItem<T extends string>(items: T[], value: T): T[] {
  return items.includes(value)
    ? items.filter((item) => item !== value)
    : [...items, value];
}

export const useUIStore = create<UIState>((set) => ({
  filters: { ...EMPTY_FILTERS },
  labelsVisible: true,
  sidebarOpen: false,
  hoveredEventId: null,
  selectedEventId: null,
  // 初始展示保持可读；用户仍可在时间轴将其调为 0（无限制）。
  maxNodes: 32,

  setFilters: (filters) => set({ filters }),
  toggleTrunk: (value) =>
    set((state) => ({
      filters: {
        ...state.filters,
        trunks: toggleArrayItem(state.filters.trunks, value),
      },
    })),
  toggleOpenSource: (value) =>
    set((state) => ({
      filters: {
        ...state.filters,
        openSources: toggleArrayItem(state.filters.openSources, value),
      },
    })),
  toggleCountry: (value) =>
    set((state) => ({
      filters: {
        ...state.filters,
        countries: toggleArrayItem(state.filters.countries, value),
      },
    })),
  toggleArchitecture: (value) =>
    set((state) => ({
      filters: {
        ...state.filters,
        architectures: toggleArrayItem(state.filters.architectures, value),
      },
    })),
  toggleCoreTech: (value) =>
    set((state) => ({
      filters: {
        ...state.filters,
        coreTechs: toggleArrayItem(state.filters.coreTechs, value),
      },
    })),
  resetFilters: () => set({ filters: { ...EMPTY_FILTERS } }),
  toggleLabels: () =>
    set((state) => ({ labelsVisible: !state.labelsVisible })),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  setHoveredEventId: (hoveredEventId) => set({ hoveredEventId }),
  setSelectedEventId: (selectedEventId) =>
    set((state) => ({
      selectedEventId:
        state.selectedEventId === selectedEventId ? null : selectedEventId,
    })),
  setMaxNodes: (maxNodes) => set({ maxNodes }),
}));
