# AI Evolution

一个使用 Next.js 14、React Three Fiber 和 Zustand 构建的 3D AI 技术生命树。

## 本地运行

```bash
npm install
npm run dev
```

浏览器打开 `http://localhost:3000`。默认后端地址为
`http://localhost:8000`；后端未启动时，页面会自动使用覆盖四条主干、五个里程碑等级和五类关联的内置演示数据。

如需修改接口地址，复制 `.env.example` 为 `.env.local`：

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_WS_URL=ws://localhost:8000/ws/tree
```

`NEXT_PUBLIC_API_BASE_URL` 也可以作为 API 地址变量使用。

## 质量检查

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

## 筛选语义

- 同一维度内为 OR，例如“文本 + 图片”会显示两个模态。
- 不同维度之间为 AND，例如“文本 + 开源”只显示开源文本模型。
- 核心技术多选为任一匹配，例如“RLHF + 超长上下文”会显示包含任意一项的模型。

## 数据接口

- `GET /api/v1/tree`
- `GET /api/v1/filters/options`
- `WS /ws/tree`

前端 API 边界同时兼容裸响应和 `{ success, data }` 响应外壳，并会把旧版连接字段与 camelCase 状态字段归一化到当前数据结构。
