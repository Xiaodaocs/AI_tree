# 🧬 AI Evolution — AI 技术发展 3D 可视化平台

> **项目口号**: "看着 AI 长大" — 用 3D 生命树呈现 AI 从 ChatGPT 时刻至今的爆发式成长
> **文档版本**: v4.0 | **更新日期**: 2026-07-23 | **分类体系**: 模态驱动四主干

---

## 一、项目概述

### 1.1 核心理念

将 AI 领域自 **2023 年 3 月（ChatGPT 发布）** 以来的发展，以**3D 生命树**的视觉隐喻呈现：

- **AI 的发展 = 一棵树的生长**：从 ChatGPT 这颗"种子"发芽，不断分叉长出新的枝干
- **时间 = 树的高度**：不是线性轴，而是从底部（2023.03）向上生长，越往上越繁茂
- **四大模态主干**：文本(🔵蓝)、图片(🟣紫)、视频(🟠橙)、其他(🟢绿) 互相缠绕、交叉关联
- **颜色深浅 = 重要性**：S 级如太阳（金色光晕），A 级如恒星，C/D 级如星空背景
- **五维属性筛选**：模态/开源/国家/架构/技术，支持组合筛选
- **周更动态演化**：每周五凌晨自动爬取最新 AI 进展，3D 树持续长高、长出新枝

### 1.2 目标用户

- AI 从业者 / 研究者：快速了解技术演进脉络
- 投资者 / 决策者：直观把握 AI 发展趋势
- 学生 / 爱好者：趣味学习 AI 发展史
- 黑客松评委：**WOW 效应拉满**

---

## 二、3D 生命树设计（核心）

### 2.1 四大模态主干设计

```
                            🌳 AI 生命树
                            │
        ┌───────────────┬───┴───┬───────────────┐
        │               │       │               │
   📝 文本          🎨 图片   🎬 视频        🔧 其他
   (Text)         (Image)   (Video)      (Other)
   🔵 智慧蓝       🟣 意识紫   🟠 能量橙      🟢 生命绿
   语言 · 理解      视觉 · 创造  动态 · 时间    代码/语音/推理
        │               │       │               │
   GPT/Claude/Qwen  MJ/SD/Flux  Sora/Runway   DeepSeek/Suno
   文心/Kimi/豆包    DALL·E/Kling  即梦/Veo    Whisper/AlphaFold
```

**为什么是模态驱动分类？**

参考径向树状图谱，按 AI 的内容**模态**（文本/图片/视频/其他）作为一级分类：
- **直观性**：用户一眼就能找到"文本模型在哪"、"图像生成在哪"
- **互斥性**：一个产品的主要模态是确定的，不会交叉
- **可筛选性**：配合开源/国家/架构/技术四个属性标签维度，形成五维筛选体系

**四大模态定义**：

| 模态 | 图标 | 颜色 | 含义 | 代表模型 |
|------|------|------|------|---------|
| 📝 **文本** | 语言 | 🔵 智慧蓝 `#4A90D9` | 语言理解/生成 | GPT-5.6, Claude 5, Qwen3, LLaMA 4, 文心, Kimi |
| 🎨 **图片** | 视觉 | 🟣 意识紫 `#9B6FD4` | 图像生成/理解 | Midjourney, DALL·E 3, Stable Diffusion, Flux |
| 🎬 **视频** | 动态 | 🟠 能量橙 `#E8873A` | 视频生成/理解 | Sora, Runway Gen3, Kling, 即梦, Pika, Veo |
| 🔧 **其他** | 多样 | 🟢 生命绿 `#4CC97A` | 代码/推理/语音/音乐/科学 | DeepSeek-R1, CodeLlama, Suno, Whisper, AlphaFold |

### 2.2 完整分类层级

> **层级**: 模态 (Level 1) → 模型系列 (Level 2) → 属性标签 (Level 3) → 事件 (Level 4)
> **五大筛选维度**: 模态 / 开源属性 / 所属国家 / 底层架构 / 核心技术
> **详细分类定义见**: [总体数据分类和结构设计.md](./总体数据分类和结构设计.md)

```
📝 文本 (text)                           🎨 图片 (image)
├── GPT 系列 (OpenAI/闭源/美国/MoE)      ├── 图像生成
│   ├── GPT-4 → 4o → o1 → o3 → GPT-5    │   ├── Midjourney (闭源/美国)
│   └── 技术: RLHF对齐, 实时联网         │   ├── DALL·E 3 (闭源/美国)
├── Claude 系列 (Anthropic/闭源/美国)    │   ├── Stable Diffusion (开源/欧洲/Diffusion)
│   ├── Claude 2 → 3 → 3.5 → 4 → 5      │   ├── Flux (开源/欧洲)
│   └── 技术: 超长上下文, RLHF对齐       │   ├── 文心一格 (闭源/中国)
├── Gemini 系列 (Google/闭源/美国)       │   └── 通义万相 (开源/中国)
├── LLaMA 系列 (Meta/开源/美国/MoE)      ├── 图像编辑/理解
├── 国内大模型                            │   ├── GPT-4V Vision
│   ├── 文心一言 (百度/闭源)             │   ├── Claude Vision
│   ├── Qwen 通义千问 (阿里/开源/MoE)    │   └── Segment Anything (Meta/开源)
│   ├── Kimi (月之暗面/半开源)            └── 3D 生成
│   ├── 豆包 (字节/闭源)                     ├── TripoSR, Luma AI
│   ├── 智谱 GLM (闭源)                      └── Meshy, CSM
│   └── DeepSeek (开源/MoE)
├── Mistral (欧洲/开源)
├── Grok (xAI/开源/MoE)
└── Command (Cohere/半开源)

🎬 视频 (video)                          🔧 其他 (other)
├── 文生视频                              ├── 代码/编程
│   ├── Sora (OpenAI/闭源/美国)          │   ├── CodeLlama (Meta/开源)
│   ├── Runway Gen-3 (闭源/美国)         │   ├── DeepSeek-Coder V2 (开源)
│   ├── Kling 快影 (快手/闭源/中国)      │   ├── StarCoder (开源)
│   ├── 即梦视频 (字节/闭源/中国)        │   └── Qwen-Coder (开源)
│   ├── Pika (闭源/美国)                 ├── 数学/推理
│   ├── Veo (Google/闭源/美国)           │   ├── DeepSeek-R1 (开源/MoE)
│   ├── Luma Dream Machine (闭源)        │   ├── o1/o3 (OpenAI/闭源)
│   └── 即梦/可灵/Wan2.1 (开源)          │   └── QwQ (阿里/开源)
├── 视频编辑/理解                         ├── 语音/音频
│   ├── HeyGen (AI数字人)                │   ├── Whisper (OpenAI/开源)
│   └── Synthesia (AI数字人)             │   ├── ElevenLabs (闭源)
└── 动态/动画                             │   └── 讯飞语音 (闭源)
    └── Stable Video Diffusion (开源)     ├── 音乐
                                           │   ├── Suno (闭源)
                                           │   └── Udio (闭源)
                                           ├── 多模态统一
                                           │   └── GPT-4o, Gemini 2.0
                                           └── 科学/垂直
                                               ├── AlphaFold (DeepMind)
                                               └── Med-PaLM (Google)
```

### 2.3 颜色编码系统

#### 颜色深浅 = 重要性

| 里程碑 | 颜色表现 | 节点大小 | 发光 | 类比 |
|--------|---------|---------|------|------|
| **S 级** | 最鲜艳 + 金色光边 `#FFD700` | XXL | 3层泛光 | 太阳 |
| **A 级** | 鲜艳标准色 | XL | 1层泛光 | 恒星 |
| **B 级** | 标准明度 | M | 微弱 | 行星 |
| **C 级** | 较低饱和 | S | 无 | 小行星 |
| **D 级** | 半透明融入背景 | XS | 无 | 尘埃 |

#### 子类别色调微调

同一主干内，子类别有 ±15-25° 色相偏移，形成"同一家但不同类"的视觉分组。

#### 视觉编码维度总览

```
          ┌─ 色相 ──→ 主干（蓝/紫/橙/绿）
          │
节点外观 ─┼─ 明度 ──→ 重要性（S/A/B/C/D）
          │
          ├─ 大小 ──→ 重要性二次确认
          │
          ├─ 形状 ──→ 内容类型（球/菱/立方/八面体）
          │
          └─ 发光 ──→ 新增脉冲 / S级金色光晕
```

### 2.4 节点形状映射

| 内容类型 | 形状 | 视觉含义 |
|----------|------|---------|
| 论文/研究 | ● 球体 | 知识的基础单元 |
| 模型发布 | ◆ 菱形 | 有棱角的突破 |
| 产品/应用 | ■ 立方体 | 可触碰的工具 |
| 硬件/芯片 | ✦ 八面体 | 坚硬的能量晶体 |
| 开源项目 | ⬡ 二十面体 | 多面的社区驱动 |
| 协议/标准 | ▮ 圆柱 | 连接上下的管道 |

### 2.5 交叉关联（核心亮点）

**不同模态之间的节点可以有关联连线**，这是项目的核心差异化：

| 关联类型 | 颜色 | 线型 | 说明 |
|----------|------|------|------|
| 🔧 技术支撑 | `#60A5FA` 电光蓝 | 实线箭头 | A 为 B 提供技术基础 |
| 📈 需求驱动 | `#4ADE80` 荧光绿 | 虚线箭头 | A 的需求推动 B 发展 |
| 🔄 协同进化 | `#A78BFA` 极光紫 | 双线 | A 和 B 互相促进 |
| ⚔️ 竞争关系 | `#FB7185` 炽焰橙红 | 波浪线 | A 和 B 是竞品 |
| 🌱 衍生关系 | `#FBBF24` 琥珀金 | 点线箭头 | A 衍生出 B |

**示例**：
```
📝 GPT-4o(文本) ──技术支撑──→ 📝 ChatGPT(文本)
🎬 Sora(视频) ──衍生关系──→ 🎬 Runway Gen-3(视频)
📝 GPT-4(文本) ────竞争关系───📝 Claude 3(文本)
🎨 Midjourney(图片) ────竞争关系───🎨 DALL·E 3(图片)
📝 Transformer(文本) ──技术支撑──→ 🎬 Sora(视频)
📝 Whisper(其他) ──技术支撑──→ 🎬 视频理解(视频)
```

### 2.6 3D 空间布局

```
Y 轴（模态分离）: 📝文本=-18, 🎨图片=-6, 🎬视频=+6, 🔧其他=+18
X 轴（时间）: 2023.03→0 到 2026.12→100
Z 轴（高度=重要性）: S级35-45, A级25-35, B级15-25, C级5-15, D级0-5
```

### 2.7 视觉编码总结

| 数据维度 | 视觉编码 | 实现方式 |
|----------|----------|----------|
| 模态 | 色相 | 🔵蓝/🟣紫/🟠橙/🟢绿 |
| 模型系列 | 色调微调 | 主干色 ±15-25° |
| 重要性 | 明度+大小+发光 | S级最亮最大 |
| 内容类型 | 节点形状 | 球/菱/立方/八面 |
| 时间 | X 轴位置 | 从左到右 |
| 关联 | 跨模态连线 | 5种颜色+线型 |
| 新增 | 脉冲动画 | 3秒脉冲光晕 |
| 开源/国家/架构/技术 | 筛选器标签 | 侧边栏多选 |

---

## 三、事件数据结构

> **详细数据结构定义见**: [总体数据分类和结构设计.md](./总体数据分类和结构设计.md) §四

```typescript
interface Event {
  // 基础
  id: string;
  title: string;
  summary: string;
  date: string;                    // "2024-05-13"
  source: string;                  // "arxiv" / "openai_blog" / "manual"
  url: string;

  // Level 1: 模态主干
  trunk: 'text' | 'image' | 'video' | 'other';
  // Level 2: 模型系列
  category: string;                // "gpt_series" / "midjourney" / "sora" / ...
  subcategory: string;             // "gpt-4o" / "mj-v6" / ...

  // Level 3: 属性标签（五大筛选维度）
  open_source: 'closed' | 'open' | 'semi';
  country: 'us' | 'china' | 'europe' | 'japan' | 'other';
  architecture: string;            // "Decoder-Only" / "MoE混合专家" / "Diffusion" / ...
  core_techs: string[];            // ["RLHF对齐", "超长上下文", ...]

  // 评分
  importance: number;              // 1.0-10.0
  sentiment: number;               // -1.0 ~ +1.0
  milestone_level: 'S' | 'A' | 'B' | 'C' | 'D';

  // 向量 & 标签
  tags: string[];
  embedding: number[];             // 1536维
  content_hash: string;            // 去重指纹

  // 3D 布局（后端计算）
  position: [number, number, number];
  size: number;
  color: string;                   // HEX，基于 trunk+importance
  shape: NodeShape;
}

interface Connection {
  source_event_id: string;
  target_event_id: string;
  relation_type: 'tech_support' | 'demand_driven' | 'co_evolution' | 'competition' | 'derivation';
  strength: number;                // 0.0-1.0
}
```

---

## 四、系统设计

### 4.1 整体架构

```
┌─────────────────────────────────────────────┐
│                   用户浏览器                  │
│         Three.js / WebGL 3D 生命树可视化      │
│         深色/浅色主题 · 四色主干 · 神圣风格    │
└──────────────────────┬──────────────────────┘
                       │ HTTPS
┌──────────────────────▼──────────────────────┐
│                  后端 API 服务                │
│         FastAPI (Python)                     │
└──────┬──────────────────────┬───────────────┘
       │                      │
       ▼                      ▼
┌──────────────┐      ┌──────────────┐
│  数据爬虫层   │      │  AI 分析层   │
│  (每周五定时) │      │  (LLM 驱动)  │
└──────┬───────┘      └──────┬───────┘
       │                      │
       ▼                      ▼
┌──────────────┐      ┌──────────────┐
│  数据源抓取   │      │  模态分类     │
│  - arXiv     │      │  属性标签提取 │
│  - HN/RSS    │      │  重要性评分   │
│  - 官方博客   │      │  关联发现     │
│  - GitHub    │      └──────┬───────┘
│  - 中文媒体   │             │
└──────────────┘             ▼
                      ┌──────────────┐
                      │  3D 布局计算  │
                      │  (四模态分布)  │
                      └──────┬───────┘
                             │
                             ▼
                      ┌──────────────┐
                      │  PostgreSQL  │
                      │  + pgvector  │
                      └──────────────┘
```

### 4.2 API 设计

```
GET  /api/v1/events              — 事件列表（支持 trunk/open/country/arch/tech 多维筛选）
GET  /api/v1/events/:id          — 事件详情 + 关联事件
GET  /api/v1/events/search       — 全文搜索
GET  /api/v1/tree                — 3D 生命树布局（节点 + 连线）
GET  /api/v1/tree/:date          — 指定日期的树快照
GET  /api/v1/tree/stats          — 树统计信息
GET  /api/v1/timeline            — 时间轴数据
GET  /api/v1/connections         — 关联关系
GET  /api/v1/filters/options     — 获取筛选器可选值列表
POST /api/v1/admin/trigger-crawl — 手动触发爬虫
WS   /ws/tree                    — 实时更新推送
```

---

## 五、数据源

### 5.1 核心数据源

| 梯队 | 数据源 | 抓取方式 | 说明 |
|------|--------|---------|------|
| ⭐⭐⭐ T1 | arXiv (cs.AI/LG/CL/RO/CV) | API | AI 论文源 |
| ⭐⭐⭐ T1 | Hacker News | API | 科技社区 |
| ⭐⭐⭐ T1 | OpenAI/DeepMind/Anthropic/Meta Blog | RSS | 官方博客 |
| ⭐⭐⭐ T1 | Papers With Code | API | 论文+代码 |
| ⭐⭐ T2 | GitHub Trending/Search | API | 开源项目 |
| ⭐⭐ T2 | 机器之心/36Kr/量子位 | RSS/网页 | 中文媒体 |
| ⭐⭐ T2 | NVIDIA/HuggingFace/Tesla Blog | RSS | 产业博客 |
| ⭐ T3 | VentureBeat/The Gradient | RSS | 科技媒体 |

### 5.2 爬取调度

| 调度类型 | 触发时间 | 范围 |
|----------|---------|------|
| **周全量** | 每周五 00:00 | 所有数据源 |
| **日增量** | 每天 06:30 | 仅 T1 源 |
| **手动触发** | 管理员请求 | 可指定 |

---

## 六、前端可视化

### 6.1 技术栈

| 技术 | 用途 |
|------|------|
| **Next.js 14** (App Router) | 前端框架 |
| **React Three Fiber** + **Drei** | 3D 渲染 |
| **postprocessing** | Bloom/Vignette 后处理 |
| **GSAP** + **@react-spring/three** | 动画 |
| **Zustand** | 状态管理 |
| **TailwindCSS** + CSS Variables | 样式 + 主题 |
| **TanStack Query** | 数据获取 |

### 6.2 页面结构

```
┌──────────────────────────────────────────────────────────────┐
│  🌿 GlassPanel Header (半透明模糊)                           │
│  🌳 AI Evolution   [🧠][🤖][⚙️][📦] 过滤    🌙/☀️ 主题    │
├──────────┬───────────────────────────────────┬───────────────┤
│ GlassPanel│                                  │ GlassPanel    │
│ Sidebar  │     3D 生命树 Canvas              │ EventCard     │
│ ┌──────┐ │   (React Three Fiber)             │ (悬停弹出)    │
│ │📝文本 │ │                                  │              │
│ │🎨图片 │ │   四大模态主干互相缠绕            │              │
│ │🎬视频 │ │   🔵蓝 🟣紫 🟠橙 🟢绿          │              │
│ │🔧其他 │ │   S级金色光晕，C/D级如星空背景   │              │
│ │      │ │   粒子飘浮，雾气弥漫              │              │
│ │开源  │ │                                  │              │
│ │国家  │ │                                  │              │
│ │架构  │ │                                  │              │
│ │技术  │ │                                  │              │
│ └──────┘ │                                  │              │
├──────────┴───────────────────────────────────┴───────────────┤
│  🌿 GlassPanel Timeline (年轮时间轴)                          │
│  ⏮  ▶/⏸  ⏭   ●━━━━━━━━━━━━━━●   0.5x 1x 2x 4x   2025.07  │
│  2023.03                          2026                        │
└──────────────────────────────────────────────────────────────┘
```

### 6.3 3D 场景核心组件

```tsx
function EvolutionTree() {
  return (
    <Canvas camera={{ position: [0, 25, 50], fov: 60 }}>
      <ambientLight intensity={0.3} />
      <pointLight position={[0, 30, 0]} color="#fbbf24" />  {/* 金色顶光 */}
      
      {/* 四大模态主干 */}
      <TreeTrunk name="text"   color="#4A90D9" y={-18} />  {/* 智慧蓝 */}
      <TreeTrunk name="image"  color="#9B6FD4" y={-6}  />  {/* 意识紫 */}
      <TreeTrunk name="video"  color="#E8873A" y={6}   />  {/* 能量橙 */}
      <TreeTrunk name="other"  color="#4CC97A" y={18}  />  {/* 生命绿 */}
      
      {/* 事件节点 */}
      {events.map(event => (
        <BranchNode 
          key={event.id}
          position={event.position}
          size={event.size}
          color={event.color}        // 基于 trunk + importance 计算
          shape={event.shape}
          glow={event.milestone_level === 'S' ? '#FFD700' : event.color}
          isNew={event.is_new}
        />
      ))}
      
      {/* 关联连线 */}
      <CrossLinks connections={connections} />
      
      {/* 后处理 */}
      <EffectComposer>
        <Bloom intensity={1.5} />
        <Vignette />
      </EffectComposer>
    </Canvas>
  );
}
```

---

## 七、开发计划

| 时间 | 任务 | 交付物 |
|------|------|--------|
| **Day 1 上午** | 爬虫框架 | arXiv API + 5 个官方博客 RSS |
| **Day 1 下午** | AI 分析管线 | 模态分类 + 属性标签提取 + 评分 + 关联分析 |
| **Day 1 晚上** | 后端 API + DB | REST API + 3D 布局计算 |
| **Day 2 上午** | 3D 生命树 | 四大模态主干 + 节点渲染 + 连线 |
| **Day 2 下午** | 交互 + 时间轴 | 旋转/缩放/悬停/五维筛选/生长动画 |
| **Day 2 晚上** | 美化 + 部署 | 发光效果 + UI polish + 上线 |

---

## 八、部署方案

```
前端 (Vercel / Cloudflare Pages)
  ↓
后端 API (Docker)
  ↓
PostgreSQL + pgvector (Docker)
```

| 资源 | 最低 | 推荐 |
|------|------|------|
| CPU | 2 核 | 4 核 |
| 内存 | 4GB | 8GB |
| 存储 | 20GB | 50GB SSD |

---

## 九、文档索引

| 文档 | 说明 |
|------|------|
| [PROJECT_SPEC.md](./PROJECT_SPEC.md) | 本文档 — 项目总体说明 (v4.0) |
| [总体数据分类和结构设计.md](./总体数据分类和结构设计.md) | ⭐ 分类宪法 — 模态驱动四主干 + 五大属性标签 + 颜色系统 + 数据结构 |
| [AI_Evolution_前端设计.md](./AI_Evolution_前端设计.md) | 前端完整设计方案 (v3.0) — 五维筛选器 + 四色主干 |
| [AI_Evolution_后端设计.md](./AI_Evolution_后端设计.md) | 后端完整设计方案 — 爬虫 + AI分析 + API |
| [AI_Evolution_AI提示词.md](./AI_Evolution_AI提示词.md) | 一次成型 AI 提示词 (v3.0) |

---

*文档版本: v4.0 | 创建时间: 2026-07-23 | 更新: 模态驱动分类（文本/图片/视频/其他）+ 五维属性筛选 + 新颜色编码系统*
