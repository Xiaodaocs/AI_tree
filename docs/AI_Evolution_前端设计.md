# 🌿 AI Evolution — 前端完整设计方案 (v3.0)

> **基于模态驱动分类体系**: 📝文本(🔵蓝) · 🎨图片(🟣紫) · 🎬视频(🟠橙) · 🔧其他(🟢绿)
> **视觉风格**: 深色/浅色 · 绿色神圣主题 · 半透明模糊 · 颜色深浅=重要性
> **五大筛选维度**: 模态 / 开源属性 / 所属国家 / 底层架构 / 核心技术
> **分类宪法**: [总体数据分类和结构设计.md](./总体数据分类和结构设计.md)

---

## 一、设计哲学

### 1.1 核心视觉：「神圣森林」

| 关键词 | 含义 | 视觉表达 |
|--------|------|----------|
| **神圣** | 对 AI 发展的敬畏感 | 泛光、粒子、脉冲、金色光晕 |
| **生命** | 树是有生命的 | 呼吸动画、生长效果、有机曲线 |
| **通透** | 信息的清晰呈现 | 半透明模糊、玻璃拟态、翡翠质感 |
| **秩序** | 四色系统不混乱 | 色相分离 90°+、明度统一、饱和度适中 |

### 1.2 四色模态主干体系

```
色轮分布（任意两色差异 ≥ 90°）:
                    🔵 蓝 (210°)
                    📝 文本
                   /    \
         🟣 紫(280°) /      \ 
           🎨 图片 ————中心———— 🎬 视频
                   \      /        🟠 橙(30°)
                    \    /
                     🔧 其他
                    🟢 绿 (150°)

颜色定义:
┌──────────┬──────────┬──────────┬──────────────────┐
│ 模态     │ HEX      │ HSL      │ 视觉含义         │
├──────────┼──────────┼──────────┼──────────────────┤
│ 📝 文本  │ #4A90D9  │ 210,55,57│ 深邃、理性、语言   │
│ 🎨 图片  │ #9B6FD4  │ 275,55,60│ 创意、视觉、想象   │
│ 🎬 视频  │ #E8873A  │ 28,72,57 │ 动感、时间、生命   │
│ 🔧 其他  │ #4CC97A  │ 150,55,55│ 多样、生长、探索   │
└──────────┴──────────┴──────────┴──────────────────┘
```

### 1.3 颜色深浅 = 重要性

| 等级 | 颜色表现 | 大小 | 发光 | 类比 |
|------|---------|------|------|------|
| **S** | 最鲜艳 + 金色描边 `#FFD700` | 2.0x | 3层 bloom | 太阳 |
| **A** | 鲜艳标准色 | 1.5x | 1层 bloom | 恒星 |
| **B** | 标准明度 | 1.0x | 微弱 | 行星 |
| **C** | 较低饱和 | 0.6x | 无 | 小行星 |
| **D** | 半透明融入背景 | 0.35x | 无 | 尘埃 |

### 1.4 五大筛选维度

| 维度 | 可选值 | 筛选器颜色 |
|------|--------|-----------|
| **模态** | 📝文本 / 🎨图片 / 🎬视频 / 🔧其他 | 蓝/紫/橙/绿 |
| **开源** | 闭源 / 开源 / 半开源 | 红/绿/黄 |
| **国家** | 美国 / 中国 / 欧洲 | 蓝/红/紫 |
| **架构** | Decoder-Only / MoE / 统一多模态 / Encoder-Decoder / Diffusion / SSM | 灰底 |
| **技术** | RLHF / 超长上下文 / 知识增强 / 视觉跨模态 / 实时联网 / Agent原生 / ... | 灰底 |

---

## 二、技术栈

| 技术 | 版本 | 用途 |
|------|------|------|
| **Next.js 14** (App Router) | 14.2+ | 框架 |
| **TypeScript** | 5.x | 语言 |
| **React Three Fiber** | 8.x | 3D 渲染 |
| **Drei** | 9.x | 3D 辅助 |
| **postprocessing** | 6.x | Bloom/Vignette |
| **GSAP** | 3.x | 生长动画 |
| **@react-spring/three** | latest | 弹性动画 |
| **Zustand** | 4.x | 状态管理 |
| **TanStack Query** | 5.x | 数据获取 |
| **TailwindCSS** | 3.4+ | 样式 |
| **framer-motion** | latest | UI 动画 |
| **Lucide React** | latest | 图标 |

---

## 三、项目目录结构

```
frontend/
├── src/
│   ├── app/
│   │   ├── layout.tsx                  # 根布局
│   │   ├── page.tsx                    # 首页（3D 生命树）
│   │   ├── loading.tsx                 # 加载态
│   │   └── globals.css                 # 全局 CSS + 主题
│   │
│   ├── components/
│   │   ├── tree/                       # 3D 生命树
│   │   │   ├── EvolutionTree.tsx       # 主场景（四大主干）
│   │   │   ├── TreeTrunk.tsx           # 半透明翡翠主干
│   │   │   ├── BranchNode.tsx          # 事件节点（颜色深浅=重要性）
│   │   │   ├── CrossLinks.tsx          # 关联连线
│   │   │   ├── ParticleField.tsx       # 神圣粒子
│   │   │   ├── ForestFog.tsx           # 雾气
│   │   │   ├── LODManager.tsx          # LOD 管理
│   │   │   └── CameraController.tsx    # 相机控制
│   │   │
│   │   ├── ui/                         # 树形 UI 组件
│   │   │   ├── GlassPanel.tsx          # 半透明模糊面板
│   │   │   ├── FilterTag.tsx           # ⭐ 筛选标签（选中/未选中）
│   │   │   ├── LeafChip.tsx            # 叶片标签
│   │   │   ├── VineDivider.tsx         # 藤蔓分割线
│   │   │   ├── SacredGlow.tsx          # 神圣光晕
│   │   │   ├── Button.tsx
│   │   │   └── SeedLoader.tsx
│   │   │
│   │   ├── layout/
│   │   │   ├── Header.tsx
│   │   │   ├── Sidebar.tsx            # ⭐ 五维筛选器（核心组件）
│   │   │   ├── Timeline.tsx
│   │   │   ├── ThemeToggle.tsx
│   │   │   └── FilterPanel.tsx
│   │   │
│   │   └── cards/
│   │       ├── EventCard.tsx           # 悬停详情（含属性标签）
│   │       └── EventCardMini.tsx
│   │
│   ├── hooks/
│   │   ├── useTheme.ts
│   │   ├── useTreeData.ts             # 数据获取 + WebSocket
│   │   ├── useFilter.ts               # ⭐ 筛选器逻辑 Hook
│   │   └── useNodeInteraction.ts
│   │
│   ├── store/
│   │   ├── treeStore.ts
│   │   ├── uiStore.ts                 # 含 filterState
│   │   └── themeStore.ts
│   │
│   ├── lib/
│   │   ├── colors.ts                  # ⭐ 颜色计算系统
│   │   ├── api.ts
│   │   └── utils.ts                   # cn()
│   │
│   ├── types/
│   │   ├── event.ts                   # ⭐ 含属性标签
│   │   ├── tree.ts
│   │   └── filter.ts                  # ⭐ 筛选器类型
│   │
│   └── styles/themes/
│       ├── light.css
│       └── dark.css
│
├── tailwind.config.ts
├── next.config.js
└── package.json
```

---

## 四、核心类型定义

```typescript
// types/event.ts

type Trunk = 'text' | 'image' | 'video' | 'other';
type OpenSource = 'closed' | 'open' | 'semi';
type Country = 'us' | 'china' | 'europe' | 'japan' | 'other';
type Architecture = 'Decoder-Only' | 'MoE混合专家' | '统一多模态原生' | 'Encoder-Decoder' | 'Diffusion' | 'SSM/Mamba' | 'other';
type CoreTech = 'RLHF对齐' | '超长上下文' | '知识增强' | '视觉跨模态' | '实时联网' | 'Agent原生' | '代码专项微调' | '数学推理增强' | '扩散生成' | '视频时序建模' | '语音原生融合' | '轻量化注意力';
type MilestoneLevel = 'S' | 'A' | 'B' | 'C' | 'D';

interface Event {
  id: string;
  title: string;
  summary: string;
  date: string;
  source: string;
  url: string;

  // Level 1: 模态主干
  trunk: Trunk;
  // Level 2: 模型系列
  category: string;
  subcategory: string;

  // Level 3: 属性标签
  open_source: OpenSource;
  country: Country;
  architecture: Architecture;
  core_techs: CoreTech[];

  // 评分
  importance: number;
  sentiment: number;
  milestone_level: MilestoneLevel;

  // 扩展
  tags: string[];
  metadata: Record<string, any>;
  company?: string;
  version?: string;
  user_count?: number;
  parameters?: string;

  // 3D 布局
  position: [number, number, number];
  size: number;
  color: string;
  shape: string;
  glow_color: string;

  // 状态
  is_new: boolean;
  related_count: number;
}

interface Connection {
  id: string;
  source_id: string;
  target_id: string;
  relation_type: 'tech_support' | 'demand_driven' | 'co_evolution' | 'competition' | 'derivation';
  strength: number;
  color: string;
  line_style: 'solid' | 'dashed' | 'dotted' | 'wavy' | 'double';
}

interface TreeLayout {
  nodes: Event[];
  connections: Connection[];
  generated_at: string;
}
```

```typescript
// types/filter.ts

interface FilterState {
  trunks: Trunk[];
  openSources: OpenSource[];
  countries: Country[];
  architectures: Architecture[];
  coreTechs: CoreTech[];
}

interface FilterOptions {
  trunk: { value: Trunk; label: string; emoji: string; color: string }[];
  open_source: { value: OpenSource; label: string; color: string }[];
  country: { value: Country; label: string; color: string }[];
  architecture: { value: Architecture; label: string }[];
  core_techs: { value: CoreTech; label: string }[];
}
```

---

## 五、颜色计算系统

```typescript
// lib/colors.ts

import type { Trunk, MilestoneLevel } from '@/types/event';

export const TRUNK_COLORS = {
  text:   { base: '#4A90D9', name: '智慧蓝', glow: '#7AB4F0', hsl: [210, 55, 57] as [number, number, number] },
  image:  { base: '#9B6FD4', name: '意识紫', glow: '#C4A0F0', hsl: [275, 55, 60] as [number, number, number] },
  video:  { base: '#E8873A', name: '能量橙', glow: '#F0B070', hsl: [28, 72, 57] as [number, number, number] },
  other:  { base: '#4CC97A', name: '生命绿', glow: '#80E0A0', hsl: [150, 55, 55] as [number, number, number] },
} as const;

export const TRUNK_Y_POSITION: Record<Trunk, number> = {
  text: -18, image: -6, video: +6, other: +18,
};

export const MILESTONE_STYLES: Record<MilestoneLevel, {
  sizeMultiplier: number;
  glowIntensity: number;
  glowColor: string | null;
  bloomLayers: number;
  saturationBoost: number;
  lightnessBoost: number;
  opacity: number;
}> = {
  S: { sizeMultiplier: 2.0,  glowIntensity: 1.0, glowColor: '#FFD700', bloomLayers: 3, saturationBoost: 20, lightnessBoost: 15, opacity: 1.0 },
  A: { sizeMultiplier: 1.5,  glowIntensity: 0.6, glowColor: null,      bloomLayers: 1, saturationBoost: 10, lightnessBoost: 5,  opacity: 1.0 },
  B: { sizeMultiplier: 1.0,  glowIntensity: 0.2, glowColor: null,      bloomLayers: 0, saturationBoost: 0,  lightnessBoost: 0,  opacity: 1.0 },
  C: { sizeMultiplier: 0.6,  glowIntensity: 0.0, glowColor: null,      bloomLayers: 0, saturationBoost: -15,lightnessBoost: -10, opacity: 0.8 },
  D: { sizeMultiplier: 0.35, glowIntensity: 0.0, glowColor: null,      bloomLayers: 0, saturationBoost: -30,lightnessBoost: -20, opacity: 0.4 },
};

export const RELATION_COLORS = {
  tech_support:   { color: '#60A5FA', lineStyle: 'solid' as const,  hasArrow: true,  name: '技术支撑' },
  demand_driven:  { color: '#4ADE80', lineStyle: 'dashed' as const, hasArrow: true,  name: '需求驱动' },
  co_evolution:   { color: '#A78BFA', lineStyle: 'double' as const, hasArrow: false, name: '协同进化' },
  competition:    { color: '#FB7185', lineStyle: 'wavy' as const,   hasArrow: false, name: '竞争关系' },
  derivation:     { color: '#FBBF24', lineStyle: 'dotted' as const, hasArrow: true,  name: '衍生关系' },
} as const;

export function computeNodeColor(
  trunk: Trunk, category: string, milestoneLevel: MilestoneLevel, isDarkMode: boolean
): string {
  const base = TRUNK_COLORS[trunk].hsl;
  const style = MILESTONE_STYLES[milestoneLevel];
  const h = base[0];
  const s = Math.max(0, Math.min(100, base[1] + style.saturationBoost));
  const l = Math.max(0, Math.min(100, base[2] + style.lightnessBoost + (isDarkMode ? 8 : 0)));
  return `hsl(${h}, ${s}%, ${l}%)`;
}

export function computeNodeSize(importance: number, milestoneLevel: MilestoneLevel): number {
  const base = 0.3 + ((importance - 1) / 9) * 1.2;
  return base * MILESTONE_STYLES[milestoneLevel].sizeMultiplier;
}
```

---

## 六、主题系统

```css
/* === styles/themes/light.css — ☀️ 晨光森林 === */
:root[data-theme="light"] {
  --trunk-text-color:      #4A90D9;
  --trunk-text-fill:       rgba(74, 144, 217, 0.20);
  --trunk-text-glow:       rgba(74, 144, 217, 0.35);
  
  --trunk-image-color:     #9B6FD4;
  --trunk-image-fill:      rgba(155, 111, 212, 0.20);
  --trunk-image-glow:      rgba(155, 111, 212, 0.35);
  
  --trunk-video-color:     #E8873A;
  --trunk-video-fill:      rgba(232, 135, 58, 0.20);
  --trunk-video-glow:      rgba(232, 135, 58, 0.35);
  
  --trunk-other-color:     #4CC97A;
  --trunk-other-fill:      rgba(76, 201, 122, 0.20);
  --trunk-other-glow:      rgba(76, 201, 122, 0.35);

  --bg-base:     #fafff7;
  --bg-surface:  #f0fdf4;
  --bg-elevated: #dcfce7;
  --bg-glass:    rgba(255, 255, 255, 0.55);

  --text-primary:   #14532d;
  --text-secondary: #166534;
  --text-muted:     #6b7280;

  --color-sacred-gold: #fbbf24;
  --trunk-fill:        rgba(22, 163, 74, 0.20);
  --trunk-blur:        20px;
  --trunk-border:      rgba(74, 222, 128, 0.35);
  --trunk-glow:        0 0 40px rgba(74, 222, 128, 0.20);
  --shadow-glow:       0 0 60px rgba(74, 222, 128, 0.15);

  --scene-bg-top:    #e8f5e9;
  --scene-fog-color: #e8f5e9;
}

/* === styles/themes/dark.css — 🌙 暗夜荧光森林 === */
:root[data-theme="dark"] {
  --trunk-text-color:      #6AA8E8;
  --trunk-text-fill:       rgba(106, 168, 232, 0.25);
  --trunk-text-glow:       rgba(106, 168, 232, 0.50);
  
  --trunk-image-color:     #B08AE0;
  --trunk-image-fill:      rgba(176, 138, 224, 0.25);
  --trunk-image-glow:      rgba(176, 138, 224, 0.50);
  
  --trunk-video-color:     #F09850;
  --trunk-video-fill:      rgba(240, 152, 80, 0.25);
  --trunk-video-glow:      rgba(240, 152, 80, 0.50);
  
  --trunk-other-color:     #60D890;
  --trunk-other-fill:      rgba(96, 216, 144, 0.25);
  --trunk-other-glow:      rgba(96, 216, 144, 0.50);

  --bg-base:     #052e16;
  --bg-surface:  rgba(5, 46, 22, 0.85);
  --bg-elevated: rgba(20, 83, 45, 0.75);
  --bg-glass:    rgba(5, 46, 22, 0.55);

  --text-primary:   #dcfce7;
  --text-secondary: #bbf7d0;
  --text-muted:     #6ee7b7;

  --color-sacred-gold: #fcd34d;
  --trunk-fill:        rgba(34, 197, 94, 0.15);
  --trunk-blur:        24px;
  --trunk-border:      rgba(74, 222, 128, 0.45);
  --trunk-glow:        0 0 60px rgba(74, 222, 128, 0.40);
  --shadow-glow:       0 0 80px rgba(74, 222, 128, 0.25);

  --scene-bg-top:    #052e16;
  --scene-fog-color: #052e16;
}
```

---

## 七、核心组件

### 7.1 `Sidebar` — 五维筛选器（核心组件）

```tsx
// components/layout/Sidebar.tsx
'use client';

import { GlassPanel } from '@/components/ui/GlassPanel';
import { FilterTag } from '@/components/ui/FilterTag';
import { VineDivider } from '@/components/ui/VineDivider';
import { useFilter } from '@/hooks/useFilter';
import { TRUNK_COLORS } from '@/lib/colors';

const TRUNK_OPTIONS = [
  { value: 'text' as const,  label: '文本', emoji: '📝', color: TRUNK_COLORS.text.base },
  { value: 'image' as const, label: '图片', emoji: '🎨', color: TRUNK_COLORS.image.base },
  { value: 'video' as const, label: '视频', emoji: '🎬', color: TRUNK_COLORS.video.base },
  { value: 'other' as const, label: '其他', emoji: '🔧', color: TRUNK_COLORS.other.base },
];

const OPEN_OPTIONS = [
  { value: 'closed' as const, label: '闭源', color: '#EF4444' },
  { value: 'open' as const,   label: '开源', color: '#22C55E' },
  { value: 'semi' as const,   label: '半开源', color: '#EAB308' },
];

const COUNTRY_OPTIONS = [
  { value: 'us' as const,     label: '美国', color: '#3B82F6' },
  { value: 'china' as const,  label: '中国', color: '#DC2626' },
  { value: 'europe' as const, label: '欧洲', color: '#8B5CF6' },
];

const ARCH_OPTIONS = [
  'Decoder-Only', 'MoE混合专家', '统一多模态原生',
  'Encoder-Decoder', 'Diffusion', 'SSM/Mamba',
];

const TECH_OPTIONS = [
  'RLHF对齐', '超长上下文', '知识增强', '视觉跨模态', '实时联网',
  'Agent原生', '代码专项微调', '数学推理增强', '扩散生成',
  '视频时序建模', '语音原生融合', '轻量化注意力',
];

export function Sidebar() {
  const { filters, toggleTrunk, toggleOpen, toggleCountry, toggleArch, toggleTech, resetAll } = useFilter();

  return (
    <GlassPanel variant="trunk" sacred className="fixed left-4 top-20 bottom-24 z-40 w-72 flex flex-col gap-3 overflow-y-auto p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-[var(--text-primary)]">🏷️ 属性筛选</h2>
        <button onClick={resetAll} className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]">
          重置
        </button>
      </div>

      <VineDivider />

      {/* 模态 */}
      <div>
        <h4 className="text-xs text-[var(--text-muted)] mb-2">一级分类</h4>
        <div className="flex flex-wrap gap-1.5">
          {TRUNK_OPTIONS.map(opt => (
            <FilterTag
              key={opt.value}
              label={`${opt.emoji} ${opt.label}`}
              active={filters.trunks.includes(opt.value)}
              color={opt.color}
              onClick={() => toggleTrunk(opt.value)}
            />
          ))}
        </div>
      </div>

      <VineDivider />

      {/* 开源 */}
      <div>
        <h4 className="text-xs text-[var(--text-muted)] mb-2">开源属性</h4>
        <div className="flex flex-wrap gap-1.5">
          {OPEN_OPTIONS.map(opt => (
            <FilterTag key={opt.value} label={opt.label}
              active={filters.openSources.includes(opt.value)}
              color={opt.color} onClick={() => toggleOpen(opt.value)} />
          ))}
        </div>
      </div>

      {/* 国家 */}
      <div>
        <h4 className="text-xs text-[var(--text-muted)] mb-2">所属国家</h4>
        <div className="flex flex-wrap gap-1.5">
          {COUNTRY_OPTIONS.map(opt => (
            <FilterTag key={opt.value} label={opt.label}
              active={filters.countries.includes(opt.value)}
              color={opt.color} onClick={() => toggleCountry(opt.value)} />
          ))}
        </div>
      </div>

      <VineDivider />

      {/* 架构 */}
      <div>
        <h4 className="text-xs text-[var(--text-muted)] mb-2">底层架构</h4>
        <div className="flex flex-wrap gap-1.5">
          {ARCH_OPTIONS.map(arch => (
            <FilterTag key={arch} label={arch}
              active={filters.architectures.includes(arch as any)}
              color="#64748b" onClick={() => toggleArch(arch as any)} />
          ))}
        </div>
      </div>

      <VineDivider />

      {/* 核心技术 */}
      <div>
        <h4 className="text-xs text-[var(--text-muted)] mb-2">核心技术</h4>
        <div className="flex flex-wrap gap-1.5">
          {TECH_OPTIONS.map(tech => (
            <FilterTag key={tech} label={tech}
              active={filters.coreTechs.includes(tech as any)}
              color="#64748b" onClick={() => toggleTech(tech as any)} />
          ))}
        </div>
      </div>
    </GlassPanel>
  );
}
```

### 7.2 `FilterTag` — 筛选标签

```tsx
// components/ui/FilterTag.tsx
import { cn } from '@/lib/utils';

interface FilterTagProps {
  label: string;
  active: boolean;
  color: string;
  onClick: () => void;
}

export function FilterTag({ label, active, color, onClick }: FilterTagProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'px-2.5 py-1 text-xs rounded-full border transition-all duration-200',
        active
          ? 'text-white font-medium shadow-lg'
          : 'bg-[#0f172a] text-[#e2e8f0] border-[#475569] hover:border-[#60a5fa] hover:bg-[#334155]'
      )}
      style={active ? {
        backgroundColor: color,
        borderColor: color,
        boxShadow: `0 0 0 2px ${color}40, 0 0 12px ${color}30`,
      } : {}}
    >
      {label}
    </button>
  );
}
```

### 7.3 `useFilter` — 筛选器 Hook

```typescript
// hooks/useFilter.ts
import { useUIStore } from '@/store/uiStore';
import { useCallback } from 'react';
import type { Trunk, OpenSource, Country, Architecture, CoreTech } from '@/types/event';

export function useFilter() {
  const { filters, setFilters } = useUIStore();

  const toggleArrayItem = <T,>(arr: T[], item: T): T[] =>
    arr.includes(item) ? arr.filter(x => x !== item) : [...arr, item];

  const toggleTrunk = useCallback((v: Trunk) => {
    setFilters({ ...filters, trunks: toggleArrayItem(filters.trunks, v) });
  }, [filters, setFilters]);

  const toggleOpen = useCallback((v: OpenSource) => {
    setFilters({ ...filters, openSources: toggleArrayItem(filters.openSources, v) });
  }, [filters, setFilters]);

  const toggleCountry = useCallback((v: Country) => {
    setFilters({ ...filters, countries: toggleArrayItem(filters.countries, v) });
  }, [filters, setFilters]);

  const toggleArch = useCallback((v: Architecture) => {
    setFilters({ ...filters, architectures: toggleArrayItem(filters.architectures, v) });
  }, [filters, setFilters]);

  const toggleTech = useCallback((v: CoreTech) => {
    setFilters({ ...filters, coreTechs: toggleArrayItem(filters.coreTechs, v) });
  }, [filters, setFilters]);

  const resetAll = useCallback(() => {
    setFilters({ trunks: [], openSources: [], countries: [], architectures: [], coreTechs: [] });
  }, [setFilters]);

  return { filters, toggleTrunk, toggleOpen, toggleCountry, toggleArch, toggleTech, resetAll };
}
```

### 7.4 `EvolutionTree` — 3D 主场景

```tsx
// components/tree/EvolutionTree.tsx
'use client';

import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stars, Line } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { TreeTrunk } from './TreeTrunk';
import { BranchNode } from './BranchNode';
import { CrossLinks } from './CrossLinks';
import { ParticleField } from './ParticleField';
import { ForestFog } from './ForestFog';
import { CameraController } from './CameraController';
import { useTreeStore } from '@/store/treeStore';
import { useThemeStore } from '@/store/themeStore';
import { TRUNK_COLORS, TRUNK_Y_POSITION } from '@/lib/colors';

export default function EvolutionTree() {
  const { nodes, connections } = useTreeStore();
  const { resolvedTheme } = useThemeStore();
  const isDark = resolvedTheme === 'dark';

  return (
    <div className="fixed inset-0 w-full h-full">
      <Canvas camera={{ position: [0, 25, 55], fov: 60 }} dpr={[1, 1.5]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}>

        <ambientLight intensity={isDark ? 0.15 : 0.3} />
        <directionalLight position={[20, 40, 20]} intensity={isDark ? 0.4 : 0.8}
          color={isDark ? '#86efac' : '#ffffff'} />
        <pointLight position={[0, 35, 0]} intensity={isDark ? 1.5 : 0.5}
          color="#fbbf24" distance={60} />

        <fog attach="fog" args={[isDark ? '#052e16' : '#e8f5e9', 20, 120]} />

        {/* 四大模态主干 */}
        <TreeTrunk name="text"  color={TRUNK_COLORS.text.base}  y={TRUNK_Y_POSITION.text}  height={45} />
        <TreeTrunk name="image" color={TRUNK_COLORS.image.base} y={TRUNK_Y_POSITION.image} height={40} />
        <TreeTrunk name="video" color={TRUNK_COLORS.video.base} y={TRUNK_Y_POSITION.video} height={38} />
        <TreeTrunk name="other" color={TRUNK_COLORS.other.base} y={TRUNK_Y_POSITION.other} height={42} />

        {/* 事件节点 */}
        {nodes.map(node => <BranchNode key={node.id} node={node} />)}

        {/* 关联连线 */}
        <CrossLinks connections={connections} />

        {/* 环境效果 */}
        <ParticleField count={isDark ? 200 : 100} color={isDark ? '#86efac' : '#fbbf24'} />
        <ForestFog color={isDark ? '#052e16' : '#e8f5e9'} />
        {isDark && <Stars radius={50} depth={50} count={2000} factor={4} fade speed={1} />}

        <CameraController />
        <OrbitControls enableDamping dampingFactor={0.05} minDistance={10} maxDistance={80}
          autoRotate autoRotateSpeed={0.5} />

        <EffectComposer>
          <Bloom intensity={isDark ? 1.8 : 1.2} luminanceThreshold={0.6} mipmapBlur />
          <Vignette offset={0.3} darkness={isDark ? 0.7 : 0.4} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
```

---

## 八、3D 空间布局

```
坐标系:
     Y（深度/模态分离）
     ↑    📝 文本 (Y = -18)   🔵蓝
     │     🎨 图片  (Y = -6)   🟣紫
     │     🎬 视频  (Y = +6)   🟠橙
     │     🔧 其他  (Y = +18)  🟢绿
     │
     └──────────────────────→ X（时间）
     2023.03              2026.12

     Z（高度 = 重要性）
     ↑  S 级 (Z = 35-45)  — 金色太阳
     │  A 级 (Z = 25-35)  — 明亮恒星
     │  B 级 (Z = 15-25)  — 行星
     │  C 级 (Z = 5-15)   — 小行星
     │  D 级 (Z = 0-5)    — 暗尘
     └──→
```

---

## 九、性能优化

| 策略 | 实现 |
|------|------|
| **LOD** | >300 节点时隐藏 D 级，远处节点缩小 |
| **实例化** | 相同形状节点用 `InstancedMesh` |
| **动态 DPR** | 根据 FPS 调整 `dpr` |
| **移动端** | 禁用 Bloom/GodRays，降低粒子数 |
| **代码分割** | 3D 组件 `dynamic()` 按需加载 |
| **TanStack Query** | 树数据缓存 5 分钟 |
| **筛选器客户端过滤** | 先获取全量数据，筛选在客户端做（响应更快） |

---

## 十、无障碍

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

- 所有交互元素有 `aria-label`
- Tab 切换节点、方向键时间轴、Space 播放/暂停
- 文字对比度 ≥ 4.5:1 (WCAG AA)
- 筛选器标签支持键盘操作

---

*文档版本: v3.0 | 模态驱动分类体系 | 2026-07-23*
