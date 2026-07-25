# AI Evolution 项目文件格式规范

> **版本**: 1.0 | **文件扩展名**: `.aitree.json` | **MIME 类型**: `application/json`

---

## 一、概述

AI Evolution 项目文件是一种基于 JSON 的数据交换格式，用于在不同实例之间传输 3D AI 生命树的完整数据集。该格式包含所有事件节点、关联关系及其元数据，支持导入/导出功能，便于与后端系统对接。

### 设计原则

1. **自包含**: 文件包含渲染完整生命树所需的所有数据
2. **可读性**: 使用 JSON 格式，便于人工检查和调试
3. **版本化**: 包含版本号，支持未来格式演进
4. **确定性**: 相同文件内容必然产生相同的布局渲染结果

---

## 二、文件结构

### 2.1 顶层结构

```json
{
  "kind": "ai-evolution-tree",
  "version": 1,
  "exported_at": "2026-07-24T12:34:56.789Z",
  "tree": {
    "generated_at": "2026-07-01T00:00:00.000Z",
    "nodes": [...],
    "connections": [...]
  }
}
```

| 字段 | 类型 | 必需 | 说明 |
|------|------|------|------|
| `kind` | string | 是 | 固定值 `"ai-evolution-tree"`，用于标识文件类型 |
| `version` | number | 是 | 文件格式版本号，当前为 `1` |
| `exported_at` | string | 是 | 导出时间，ISO 8601 格式 |
| `tree` | object | 是 | 树数据对象，包含节点和关系 |

### 2.2 `tree` 对象

```json
{
  "generated_at": "2026-07-01T00:00:00.000Z",
  "nodes": [...],
  "connections": [...]
}
```

| 字段 | 类型 | 必需 | 说明 |
|------|------|------|------|
| `generated_at` | string | 是 | 树数据生成时间，ISO 8601 格式 |
| `nodes` | array | 是 | 事件节点数组 |
| `connections` | array | 是 | 关联关系数组 |

---

## 三、事件节点（Node）

### 3.1 必需字段

| 字段 | 类型 | 说明 | 示例 |
|------|------|------|------|
| `id` | string | 唯一标识符 | `"gpt-4o"` |
| `title` | string | 事件标题 | `"GPT-4o"` |
| `summary` | string | 事件摘要 | `"OpenAI 发布多模态模型..."` |
| `date` | string | 事件日期，ISO 8601 格式 | `"2024-05-13"` |
| `trunk` | string | 模态主干：`"text"` \| `"image"` \| `"video"` \| `"other"` | `"text"` |
| `category` | string | 模型系列 | `"gpt_series"` |
| `subcategory` | string | 子类别 | `"gpt-4o"` |
| `open_source` | string | 开源属性：`"closed"` \| `"open"` \| `"semi"` | `"closed"` |
| `country` | string | 所属国家：`"us"` \| `"china"` \| `"europe"` \| `"japan"` \| `"other"` | `"us"` |
| `architecture` | string | 底层架构 | `"MoE混合专家"` |
| `core_techs` | array | 核心技术数组 | `["RLHF对齐", "超长上下文"]` |
| `importance` | number | 重要性评分（1.0-10.0） | `9.2` |
| `milestone_level` | string | 里程碑等级：`"S"` \| `"A"` \| `"B"` \| `"C"` \| `"D"` | `"S"` |

### 3.2 可选字段

| 字段 | 类型 | 说明 |
|------|------|------|
| `source` | string | 数据来源 |
| `source_url` | string | 来源链接 |
| `sentiment` | number | 情感倾向（-1.0 ~ +1.0） |
| `shape` | string | 节点形状：`"sphere"` \| `"diamond"` \| `"cube"` \| `"octahedron"` \| `"icosahedron"` \| `"cylinder"` \| `"torus"` |
| `is_new` | boolean | 是否为新增事件 |
| `company` | string | 所属公司 |
| `version` | string | 版本号 |
| `related_count` | number | 关联事件数量 |
| `tags` | array | 标签数组 |
| `taxonomy_concepts` | array | 技术概念数组 |
| `taxonomy` | object | 完整分类信息 |
| `metadata` | object | 扩展元数据 |

### 3.3 示例节点

```json
{
  "id": "gpt-4o",
  "title": "GPT-4o",
  "summary": "OpenAI 发布多模态模型 GPT-4o，支持文本、图像、音频统一处理",
  "date": "2024-05-13",
  "trunk": "text",
  "category": "gpt_series",
  "subcategory": "gpt-4o",
  "open_source": "closed",
  "country": "us",
  "architecture": "MoE混合专家",
  "core_techs": ["RLHF对齐", "超长上下文", "视觉跨模态"],
  "importance": 9.2,
  "milestone_level": "S",
  "shape": "diamond",
  "is_new": false,
  "company": "OpenAI",
  "version": "4o",
  "related_count": 12,
  "tags": ["多模态", "实时交互", "API"],
  "metadata": {
    "parameters": "~1.8T MoE",
    "context_length": 128000
  }
}
```

---

## 四、关联关系（Connection）

### 4.1 必需字段

| 字段 | 类型 | 说明 | 示例 |
|------|------|------|------|
| `id` | string | 唯一标识符 | `"conn-1"` |
| `source_id` | string | 源事件 ID | `"gpt-4"` |
| `target_id` | string | 目标事件 ID | `"gpt-4o"` |
| `relation_type` | string | 关系类型 | `"tech_support"` |
| `strength` | number | 关系强度（0.0-1.0） | `0.85` |

### 4.2 关系类型

| 类型 | 颜色 | 线型 | 说明 |
|------|------|------|------|
| `tech_support` | 电光蓝 | 实线箭头 | 技术支撑 |
| `demand_driven` | 荧光绿 | 虚线箭头 | 需求驱动 |
| `co_evolution` | 极光紫 | 双线 | 协同进化 |
| `competition` | 炽焰橙红 | 波浪线 | 竞争关系 |
| `derivation` | 琥珀金 | 点线箭头 | 衍生关系 |

### 4.3 可选字段

| 字段 | 类型 | 说明 |
|------|------|------|
| `description` | string | 关系描述 |
| `color` | string | 自定义颜色（覆盖默认） |
| `line_style` | string | 线型：`"solid"` \| `"dashed"` \| `"dotted"` \| `"wavy"` \| `"double"` |
| `has_arrow` | boolean | 是否显示箭头 |

### 4.4 示例关系

```json
{
  "id": "conn-gpt4-to-gpt4o",
  "source_id": "gpt-4",
  "target_id": "gpt-4o",
  "relation_type": "derivation",
  "strength": 0.92,
  "description": "GPT-4o 是 GPT-4 的多模态演进版本",
  "has_arrow": true
}
```

---

## 五、兼容性格式

### 5.1 完整项目文件

包含 `kind`、`version`、`exported_at` 字段的标准格式：

```json
{
  "kind": "ai-evolution-tree",
  "version": 1,
  "exported_at": "2026-07-24T12:34:56.789Z",
  "tree": {
    "generated_at": "2026-07-01T00:00:00.000Z",
    "nodes": [...],
    "connections": [...]
  }
}
```

### 5.2 裸树数据

仅包含 `tree` 内容的简化格式（也支持导入）：

```json
{
  "generated_at": "2026-07-01T00:00:00.000Z",
  "nodes": [...],
  "connections": [...]
}
```

或直接：

```json
{
  "nodes": [...],
  "connections": [...]
}
```

---

## 六、导入/导出行为

### 6.1 导出

- **触发**: 点击 Header 的下载按钮
- **文件名**: `ai-evolution-tree-YYYYMMDD-HHmm.aitree.json`
- **内容**: 当前所有事件节点和关联关系（未筛选）
- **节点排序**: 按 `id` 字母顺序排序（确定性）

### 6.2 导入

- **触发**: 点击 Header 的上传按钮，选择 `.json` 或 `.aitree.json` 文件
- **验证**: 检查文件格式、版本号、必需字段
- **错误处理**: 格式错误时显示中文错误提示
- **数据源标记**: 导入后 `source` 标记为 `'file'`，不自动重连后端

### 6.3 版本兼容性

- **相同版本**: 直接解析
- **文件版本 < 当前版本**: 尝试兼容解析
- **文件版本 > 当前版本**: 拒绝导入，提示升级应用

---

## 七、布局算法

导入后的 3D 布局由前端确定性算法自动计算，保证相同文件内容产生相同渲染结果：

1. **主干分布**: 四条一级主干在俯视图呈正方形四角（text=前左, image=后左, video=后右, other=前右）
2. **分支伸展**: 二、三级枝沿各自主干的径向方向扇形展开
3. **碰撞检测**: 标签和产品节点使用 3D 距离判定，避免重叠
4. **输入顺序无关**: 无论节点数组顺序如何，相同 ID 集合产生相同布局

---

## 八、后端对接

### 8.1 API 响应格式

后端可通过 `/api/v1/tree` 端点返回与项目文件 `tree` 对象相同格式的数据：

```typescript
interface TreeResponse {
  generated_at: string;
  nodes: Event[];
  connections: Connection[];
}
```

### 8.2 WebSocket 增量更新

后端可通过 WebSocket 推送增量更新，前端支持以下消息类型：

- `new_node`: 新增节点
- `new_connection`: 新增关系
- `layout_updated`: 布局重算完成
- `crawl_completed`: 爬虫任务完成

### 8.3 数据校验

前端对导入数据执行以下校验：

1. **格式校验**: JSON 语法正确
2. **结构校验**: 包含 `nodes` 或 `tree.nodes`
3. **字段校验**: 节点必需字段完整
4. **类型校验**: 枚举值在允许范围内
5. **范围校验**: 数值在合理范围内（如 importance 1.0-10.0）

---

## 九、示例文件

### 9.1 最小示例

```json
{
  "kind": "ai-evolution-tree",
  "version": 1,
  "exported_at": "2026-07-24T12:00:00.000Z",
  "tree": {
    "generated_at": "2026-07-01T00:00:00.000Z",
    "nodes": [
      {
        "id": "gpt-4o",
        "title": "GPT-4o",
        "summary": "多模态模型",
        "date": "2024-05-13",
        "trunk": "text",
        "category": "gpt_series",
        "subcategory": "gpt-4o",
        "open_source": "closed",
        "country": "us",
        "architecture": "MoE混合专家",
        "core_techs": ["RLHF对齐"],
        "importance": 9.2,
        "milestone_level": "S"
      }
    ],
    "connections": []
  }
}
```

### 9.2 完整示例

参见 `frontend/src/lib/mockData.ts` 中的 `DEMO_TREE` 对象，包含 51 个事件节点。

---

## 十、版本历史

| 版本 | 日期 | 变更 |
|------|------|------|
| 1.0 | 2026-07-24 | 初始版本，支持基本导入/导出 |

---

*文档版本: 1.0 | 最后更新: 2026-07-24*
