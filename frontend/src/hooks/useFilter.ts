'use client';

import { useMemo } from 'react';

import { useUIStore } from '@/store/uiStore';
import type { Event } from '@/types/event';
import type { FilterState } from '@/types/filter';
import type { Connection } from '@/types/tree';

/**
 * 同一筛选维度内使用 OR，不同维度之间使用 AND。
 * 空数组代表该维度不过滤。
 */
export function matchesEvent(event: Event, filters: FilterState): boolean {
  const matchesTrunk =
    filters.trunks.length === 0 || filters.trunks.includes(event.trunk);
  const matchesOpenSource =
    filters.openSources.length === 0 ||
    filters.openSources.includes(event.open_source);
  const matchesCountry =
    filters.countries.length === 0 ||
    filters.countries.includes(event.country);
  const matchesArchitecture =
    filters.architectures.length === 0 ||
    filters.architectures.includes(event.architecture);
  const matchesCoreTech =
    filters.coreTechs.length === 0 ||
    filters.coreTechs.some((tech) => event.core_techs.includes(tech));

  return (
    matchesTrunk &&
    matchesOpenSource &&
    matchesCountry &&
    matchesArchitecture &&
    matchesCoreTech
  );
}

export function filterEvents(events: Event[], filters: FilterState): Event[] {
  return events.filter((event) => matchesEvent(event, filters));
}

export function filterConnections(
  connections: Connection[],
  visibleEvents: Event[],
): Connection[] {
  const visibleIds = new Set(visibleEvents.map((event) => event.id));
  return connections.filter(
    (connection) =>
      visibleIds.has(connection.source_id) &&
      visibleIds.has(connection.target_id),
  );
}

export function countActiveFilters(filters: FilterState): number {
  return Object.values(filters).reduce(
    (total, values) => total + values.length,
    0,
  );
}

export function useFilter() {
  const filters = useUIStore((state) => state.filters);
  const toggleTrunk = useUIStore((state) => state.toggleTrunk);
  const toggleOpen = useUIStore((state) => state.toggleOpenSource);
  const toggleCountry = useUIStore((state) => state.toggleCountry);
  const toggleArch = useUIStore((state) => state.toggleArchitecture);
  const toggleTech = useUIStore((state) => state.toggleCoreTech);
  const resetAll = useUIStore((state) => state.resetFilters);
  const labelsVisible = useUIStore((state) => state.labelsVisible);
  const toggleLabels = useUIStore((state) => state.toggleLabels);

  const activeCount = useMemo(() => countActiveFilters(filters), [filters]);

  return {
    filters,
    activeCount,
    labelsVisible,
    toggleTrunk,
    toggleOpen,
    toggleCountry,
    toggleArch,
    toggleTech,
    toggleLabels,
    resetAll,
  };
}
