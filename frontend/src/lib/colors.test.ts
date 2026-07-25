import { describe, expect, it } from 'vitest';

import {
  computeCategoryHueOffset,
  computeNodeColor,
  computeNodeSize,
  MILESTONE_STYLES,
  readableTextColor,
  TRUNK_COLORS,
  TRUNK_Y_POSITION,
  withAlpha,
} from './colors';

describe('颜色计算系统', () => {
  it('严格保留四条主干的颜色和 Y 轴位置', () => {
    expect(TRUNK_COLORS.text.base).toBe('#4A90D9');
    expect(TRUNK_COLORS.image.base).toBe('#9B6FD4');
    expect(TRUNK_COLORS.video.base).toBe('#E8873A');
    expect(TRUNK_COLORS.other.base).toBe('#4CC97A');
    expect(TRUNK_Y_POSITION).toEqual({
      text: -18,
      image: -6,
      video: 6,
      other: 18,
    });
  });

  it('同一模型系列的色相偏移稳定', () => {
    expect(computeCategoryHueOffset('gpt_series')).toBe(
      computeCategoryHueOffset('gpt_series'),
    );
  });

  it('深色模式对饱和度和明度各提升 10', () => {
    const light = computeNodeColor('text', '', 'B', false);
    const dark = computeNodeColor('text', '', 'B', true);
    expect(light).toMatch(/55%, 57%\)$/);
    expect(dark).toMatch(/65%, 67%\)$/);
  });

  it('按 S-A-B-C-D 倍率计算节点大小', () => {
    const base = computeNodeSize(5, 'B');
    expect(computeNodeSize(5, 'S')).toBeCloseTo(
      base * MILESTONE_STYLES.S.sizeMultiplier,
      2,
    );
    expect(computeNodeSize(5, 'D')).toBeCloseTo(
      base * MILESTONE_STYLES.D.sizeMultiplier,
      2,
    );
  });

  it('将异常重要性限制在 1 到 10', () => {
    expect(computeNodeSize(-100, 'B')).toBe(computeNodeSize(1, 'B'));
    expect(computeNodeSize(100, 'B')).toBe(computeNodeSize(10, 'B'));
  });

  it('为筛选实色背景选择对比度更高的文字颜色', () => {
    expect(readableTextColor('#4A90D9')).toBe('#0F172A');
    expect(readableTextColor('#4CC97A')).toBe('#0F172A');
    expect(readableTextColor('#DC2626')).toBe('#FFFFFF');
  });

  it('为 HSL 等非十六进制颜色生成有效的透明混色表达式', () => {
    expect(withAlpha('hsl(210, 55%, 57%)', 0.21)).toBe(
      'color-mix(in srgb, hsl(210, 55%, 57%) 21%, transparent)',
    );
  });
});
