import { describe, expect, it } from 'vitest';

import { DEMO_CONNECTIONS, DEMO_EVENTS } from '@/lib/mockData';
import { EMPTY_FILTERS, type FilterState } from '@/types/filter';
import {
  countActiveFilters,
  filterConnections,
  filterEvents,
  matchesEvent,
} from './useFilter';

describe('五维筛选', () => {
  it('空筛选显示全部事件', () => {
    expect(filterEvents(DEMO_EVENTS, EMPTY_FILTERS)).toHaveLength(
      DEMO_EVENTS.length,
    );
  });

  it('同维度内使用 OR', () => {
    const filters: FilterState = {
      ...EMPTY_FILTERS,
      trunks: ['text', 'image'],
    };
    const result = filterEvents(DEMO_EVENTS, filters);
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((event) => ['text', 'image'].includes(event.trunk))).toBe(
      true,
    );
  });

  it('不同维度之间使用 AND', () => {
    const sourceEvent = DEMO_EVENTS.find(
      (event) => event.trunk === 'text' && event.open_source === 'open',
    );
    expect(sourceEvent).toBeDefined();
    const filters: FilterState = {
      ...EMPTY_FILTERS,
      trunks: ['text'],
      openSources: ['open'],
      // 原始 HTML 没有国家字段，因此演示数据诚实地归入 other。
      countries: ['other'],
    };
    const result = filterEvents(DEMO_EVENTS, filters);
    expect(result.length).toBeGreaterThan(0);
    expect(
      result.every(
        (event) =>
          event.trunk === 'text' &&
          event.open_source === 'open' &&
          event.country === 'other',
      ),
    ).toBe(true);
  });

  it('核心技术多选使用任一匹配', () => {
    const filters: FilterState = {
      ...EMPTY_FILTERS,
      coreTechs: ['RLHF对齐', '超长上下文'],
    };
    const result = filterEvents(DEMO_EVENTS, filters);
    expect(result.length).toBeGreaterThan(0);
    expect(
      result.every((event) =>
        event.core_techs.some((tech) => filters.coreTechs.includes(tech)),
      ),
    ).toBe(true);
  });

  it('筛选连线时不会保留悬空端点', () => {
    const visible = filterEvents(DEMO_EVENTS, {
      ...EMPTY_FILTERS,
      trunks: ['video'],
    });
    const connections = filterConnections(DEMO_CONNECTIONS, visible);
    const ids = new Set(visible.map((event) => event.id));
    expect(
      connections.every(
        (connection) =>
          ids.has(connection.source_id) && ids.has(connection.target_id),
      ),
    ).toBe(true);
  });

  it('准确统计活跃标签数', () => {
    expect(
      countActiveFilters({
        ...EMPTY_FILTERS,
        trunks: ['text', 'video'],
        countries: ['china'],
      }),
    ).toBe(3);
  });

  it('单事件谓词遵守所有维度', () => {
    const event = DEMO_EVENTS.find((item) => item.title === 'DeepSeek');
    expect(event).toBeDefined();
    expect(
      matchesEvent(event!, {
        ...EMPTY_FILTERS,
        trunks: ['text'],
        architectures: ['MoE混合专家'],
        coreTechs: ['数学推理增强', '实时联网'],
      }),
    ).toBe(true);
  });
});
