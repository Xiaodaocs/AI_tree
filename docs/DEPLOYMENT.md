# AI Evolution 部署方案

> 目标：从零部署到「能正常运作」——前端 Vercel + 后端 Koyeb + Supabase（DB/Auth），每周五 00:00 自动爬虫 + AI 总结 + 修补 `.aitree.json` 供前端渲染。本地也能完整测试。

---

## 0. 架构总览

```
┌──────────────┐   HTTPS/WS    ┌──────────────────┐
│ 前端 Vercel  │ ─────────────▶│ 后端 Koyeb      │
│ Next.js+R3F  │               │ FastAPI(uvicorn) │
│ +Supabase-js │ ◀─────────────│ +APScheduler     │
└──────┬───────┘   .aitree.json │ (周五0点 cron)   │
       │ (Auth JWT)              └────────┬─────────┘
       ▼                                  ▼
┌──────────────────────────────────────────┐
│            Supabase                       │
│  PostgreSQL+pgvector │ Auth │ Storage     │
│  events / crawl_logs / tree_state        │
│  tree_state.blob = 当前 .aitree.json     │
└──────────────────────────────────────────┘
```

| 组件 | 平台 | 免费额度 | 用途 |
|---|---|---|---|
| 前端 | Vercel | 充足 | Next.js 静态/SSR |
| 后端 | Koyeb | 1 nano（512MB，需账号验证）| FastAPI + APScheduler 常驻 |
| DB/Auth | Supabase | 500MB PG + Auth | 数据 + 账户 |
| LLM | 火山方舟(kimi-k3) | 按量 | AI 总结/枝干判断 |

**为什么后端不在 Vercel？** 爬虫 + AI 总结每次跑几分钟，超出 Vercel Serverless 超时（免费约 10s）。后端需常驻进程跑 APScheduler 周五定时。

---

## 1. 前置准备（账号 + 密钥）

1. **Supabase**：https://supabase.com 注册，新建项目，记下：
   - `Project URL`（如 `https://xxxx.supabase.co`）
   - `anon public key`
   - `service_role key`（后端用，保密）
   - `JWT secret`（Project Settings > API > JWT Secret）
   - 数据库密码
2. **Koyeb**：https://www.koyeb.com 注册（建议 GitHub 登录），完成账号验证。可装可选 CLI：https://www.koyeb.com/docs/cli 。
3. **火山方舟 LLM**：已有 `LLM_API_KEY`/`LLM_MODEL=kimi-k3`。**部署前请轮换该 key**（它在 `backed/.env` 中存在过，应视为已暴露）。

---

## 2. Supabase 配置（DB + pgvector + Auth）

### 2.1 启用 pgvector
Supabase Dashboard > SQL Editor，执行：
```sql
create extension if not exists vector;
```

### 2.2 拿连接串
Project Settings > Database > Connection string > **Transaction pooler**（端口 `6543`）。
格式改为 asyncpg：
```
postgresql+asyncpg://postgres.xxxx:[PASSWORD]@aws-0-[region].pooler.supabase.com:6543/postgres
```

### 2.3 跑迁移（建表）
在 `backed/` 目录：
```powershell
# 用 Supabase 连接串覆盖 .env 的 DATABASE_URL
$env:DATABASE_URL="postgresql+asyncpg://postgres.xxxx:[PASSWORD]@aws-0-[region].pooler.supabase.com:6543/postgres"
.venv\Scripts\python.exe -m alembic upgrade head
```
执行后建出 `events / connections / crawl_logs / tree_snapshots / dynamic_categories / branch_creation_logs / tree_state` 等表。

### 2.4 导入历史数据（可选）
若想保留后端工程师本地库的历史 events：
```powershell
# 把 backed/data.sql 上传到 Supabase SQL Editor 执行（或用 psql）
psql "postgresql://postgres.xxxx:[PASSWORD]@aws-0-[region].pooler.supabase.com:6543/postgres" -f backed/data.sql
```

### 2.5 导入种子 .aitree.json（必做，前端首次渲染的数据源）
```powershell
$env:DATABASE_URL="<同上 Supabase 连接串>"
.venv\Scripts\python.exe scripts\seed_tree_state.py ../ai-tree-3d-v2.aitree.json
```
看到 `✅ 已导入 seed .aitree.json：nodes=187 ...` 即成功。这会把 187 节点的初始树写入 `tree_state` 表。

### 2.6 Auth 配置
- Dashboard > Authentication > Providers > Email：开启。
- **本地测试建议**：Authentication > Settings 关闭「Confirm email」，注册即可登录（生产可按需开启）。
- 若要限制注册：Settings > 关闭「Allow new users to sign up」后手动建用户。

---

## 3. 后端部署（Koyeb）

### 3.1 准备 Dockerfile（已存在 `backed/docker/Dockerfile`）
已 `EXPOSE 8000` + `uvicorn 0.0.0.0:8000`，Koyeb 直接用。若 `playwright` 让镜像太重，可暂时从 `pyproject.toml` 移除（中文媒体爬虫的 Playwright 降级路径会跳过，不影响主流程）。

### 3.2 创建 Koyeb 服务
1. Koyeb 控制台 > Create Service > 选 GitHub 仓库（含 `backed/` 目录）。
2. Builder 选 **Docker**，Dockerfile 路径 `backed/docker/Dockerfile`。
3. Port 设为 **8000**（与 Dockerfile EXPOSE 一致），Path `/`。
4. Instance 选 **nano**（免费，512MB，常驻不睡）。
5. Region 选离 Supabase 近的。
> Koyeb nano 常驻不睡，APScheduler 周五 0 点定时可靠。无需 `fly.toml` 之类的配置文件。

### 3.3 设置环境变量
Koyeb 控制台 > Service > Environment Variables，逐条添加（值原样填，不要外加引号）：
```
DATABASE_URL=postgresql+asyncpg://postgres.xxxx:[PASSWORD]@aws-0-[region].pooler.supabase.com:6543/postgres
ENVIRONMENT=production
DEBUG=false
LOG_LEVEL=INFO
SECRET_KEY=<随机强密码>
LLM_BASE_URL=https://ark.cn-beijing.volces.com/api/plan/v3
LLM_API_KEY=<轮换后的新 key>
LLM_MODEL=kimi-k3
LLM_EMBEDDING_MODEL=
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_JWT_SECRET=<Supabase JWT secret>
SUPABASE_ANON_KEY=<anon key>
API_CORS_ORIGINS=["https://your-app.vercel.app","http://localhost:3000"]
WEEKLY_DIGEST_ENABLED=true
WEEKLY_MAX_NEW_NODES=10
MONITOR_TOKEN=<随机字符串，访问 /admin/monitor 用>
```

### 3.4 部署并验证
点 Deploy。部署成功后拿到 `https://<your-app>.koyeb.app`，验证：
```
curl https://<your-app>.koyeb.app/api/v1/health
curl https://<your-app>.koyeb.app/api/v1/tree        # 应返回 nodes/trunks
curl https://<your-app>.koyeb.app/api/v1/admin/monitor?key=<MONITOR_TOKEN>
```

---

## 4. 前端部署（Vercel）

### 4.1 导入项目
Vercel Dashboard > New Project > Import `frontend` 目录。

### 4.2 环境变量
| 变量 | 值 |
|---|---|
| `NEXT_PUBLIC_API_URL` | `https://<your-app>.koyeb.app` |
| `NEXT_PUBLIC_WS_URL` | `wss://<your-app>.koyeb.app/ws/tree` |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://xxxx.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |

### 4.3 构建与域名
Build command `npm run build`，Output 目录默认 `.next`。部署后拿到 `https://your-app.vercel.app`。

### 4.4 回填 CORS
把上一步的 Vercel 域名加到后端 `API_CORS_ORIGINS`：
```powershell
在 Koyeb 控制台 Environment Variables 更新 API_CORS_ORIGINS=["https://your-app.vercel.app","http://localhost:3000"]
```

---

## 5. 周五定时验证

1. **看日志**：Koyeb 控制台 > Service > Logs，搜 `weekly_digest`。APScheduler 启动时会打印 `scheduler.started day_of_week=fri hour=0`。
2. **立即手测**（不等周五）：监控面板点 `trigger-digest`，或：
   ```powershell
   # 先登录拿 JWT（用 Supabase REST）
   $jwt = (Invoke-RestMethod -Method Post -Uri "https://xxxx.supabase.co/auth/v1/token?grant_type=password" `
     -Headers @{"apikey"="<anon>"} -ContentType "application/json" `
     -Body '{"email":"you@x.com","password":"xxxx"}').access_token
   curl -X POST https://<your-app>.koyeb.app/api/v1/admin/trigger-digest `
     -H "Authorization: Bearer $jwt" -H "Content-Type: application/json" -d '{"crawl_type":"manual"}'
   ```
3. **看结果**：`/admin/monitor?key=<TOKEN>` 会显示本次新增 ≤10 节点 + 新枝干 + 树统计。
4. **前端自动更新**：完成后端 WS 推送 `tree_updated`，前端 invalidate 后重新拉取 `.aitree.json`，新节点以 `is_new` 脉冲出现。

> 时区：APScheduler 用 UTC。`每周五 00:00 UTC` = 北京时间周五 08:00。若要北京时间周五 0 点，设 `WEEKLY_CRON_HOUR=16`（UTC 周四 16:00 = 北京周五 00:00）。

---

## 6. 本地完整测试

### 6.1 后端（连同一 Supabase）
```powershell
cd backed
# 编辑 .env，把 DATABASE_URL / SUPABASE_* / LLM_* 填上（与线上一致或本地 PG）
.venv\Scripts\python.exe -m alembic upgrade head   # 首次
.venv\Scripts\python.exe scripts\seed_tree_state.py ..\ai-tree-3d-v2.aitree.json  # 首次
.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
# 或双击 start_demo.bat（用本地 PG 时）
```
验证：`http://localhost:8000/api/v1/admin/monitor`（开发模式免 key）。

### 6.2 一键跑周更全流程
```powershell
cd backed
scripts\run_weekly_local.bat
# 或：.venv\Scripts\python.exe scripts\run_weekly_local.py --max-new 10
```
打印结构化报告：新增节点/枝干/AI 摘要/耗时。结果同步进 Supabase `tree_state`。

### 6.3 前端
```powershell
cd frontend
copy .env.example .env.local   # 填 NEXT_PUBLIC_API_URL=http://localhost:8000 等
npm install
npm run dev
```
打开 `http://localhost:3000`：
- 后端在跑 → 3D 树从后端 `.aitree.json` 渲染（动态枝干）。
- 后端没起 → 自动降级到内置 DEMO_TREE，底部提示「演示数据」。
- 注册/登录走 Supabase Auth（未配 Supabase 则降级 localStorage 演示）。

### 6.4 端到端检查清单
- [ ] 3D 树从后端数据渲染（非 demo）
- [ ] 动态枝干布局生效（trunks 透传）
- [ ] 五维筛选器工作（`/api/v1/filters/options`）
- [ ] 时间轴可拖动
- [ ] 注册→登录→UserMenu 显示用户名
- [ ] `run_weekly_local.bat` 跑完后，刷新前端看到新节点（is_new 脉冲）
- [ ] `/admin/monitor` 显示新增节点与树统计
- [ ] 下载 `http://localhost:8000/api/v1/tree/aitree.json` 能导入前端

---

## 7. 关键端点速查

| 方法 | 路径 | 鉴权 | 用途 |
|---|---|---|---|
| GET | `/api/v1/tree` | 公开 | 前端主数据 `{nodes,connections,trunks,generated_at}` |
| GET | `/api/v1/tree/aitree.json` | 公开 | 下载完整 .aitree.json |
| GET | `/api/v1/filters/options` | 公开 | 五维筛选选项 |
| GET | `/api/v1/events/{id}` | 公开 | 事件详情 |
| WS | `/ws/tree` | 公开 | 实时更新推送 |
| GET | `/api/v1/admin/monitor` | dev 开放 / prod `?key=` | 监控面板 |
| POST | `/api/v1/admin/trigger-digest` | Bearer | 手动触发周更全流程 |
| POST | `/api/v1/admin/trigger-crawl` | Bearer | 仅爬虫 |
| GET | `/api/v1/admin/crawl-logs` | Bearer | 爬虫日志 |
| GET | `/api/v1/health` | 公开 | 健康检查 |

---

## 8. 故障排查 / 运维

| 现象 | 排查 |
|---|---|
| 前端一直显示「演示数据」 | 后端没起或 CORS；查 `NEXT_PUBLIC_API_URL`、`API_CORS_ORIGINS`、Koyeb Logs |
| 3D 树只有 4 主干、无动态枝干 | `fetchTreeData` 未透传 `trunks`（确认 api.ts 改动）或后端 `/tree` 返回里无 `trunks` |
| 注册后登录失败 | Supabase 开了「Confirm email」；关掉或查收验证邮件 |
| `/admin/trigger-digest` 401 | Bearer token 过期/无效；重新登录拿新 JWT |
| 周五没自动跑 | Koyeb 服务未常驻或被限流；确认 Instance=nano 且服务 Running；查 Koyeb Logs 的 scheduler 行 |
| LLM 总结失败 | `LLM_API_KEY` 无效/欠费；`/admin/monitor` 看 crawl_log 错误数；流程有 fallback 不中断 |
| Supabase 连接数超限 | 确认用 pooler 端口 6543；`DATABASE_POOL_SIZE=10` |
| 内存不足（Koyeb nano 512MB） | 爬虫并发高；调小 `crawl_concurrent_limit`，或升级 Instance |

### 密钥轮换
- `LLM_API_KEY`：火山方舟控制台轮换 → `在 Koyeb 控制台更新 LLM_API_KEY` → 更新本地 `.env`。
- `SUPABASE_JWT_SECRET`：Supabase 项目轮换 JWT secret 会踢出所有用户；安排在低峰期。
- `MONITOR_TOKEN`：在 Koyeb 控制台更新 MONITOR_TOKEN。

### 备份
- `.aitree.json` 每次周更都在 `tree_state` 表留一行（历史快照）。
- 导出当前：`curl https://<app>.koyeb.app/api/v1/tree/aitree.json > backup.aitree.json`。
- DB 备份：Supabase Dashboard > Database > Backups（免费版每日自动）。

---

## 9. 费用预估（免费额度内）

| 项 | 免费额度 | 本项目用量 |
|---|---|---|
| Vercel | 100GB 带宽/月 | 静态站，远低于 |
| Koyeb | 1 × nano 512MB 常驻 | 1 台后端，够用 |
| Supabase | 500MB DB + 50000 MAU | 数据 <50MB，用户少 |
| 火山方舟 LLM | 按量 | 每周 ≤10 节点 + 枝干判断 ≈ 几千 token/周，极低 |

**结论：正常运营下可完全在免费额度内。**

---

*文档版本 1.0 | 2026-07-25 | 配合 v2 .aitree.json + APScheduler + Supabase 架构*
