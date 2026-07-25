# AI Evolution 上线准备指南

> 部署前你需要先准备好的外部服务与凭据。每个都讲清「是什么 / 为什么选它不选别的 / 免费额度 / 怎么准备 / 会拿到什么」。
> 部署本身的具体命令见 [DEPLOYMENT.md](./DEPLOYMENT.md)；本文是它的前置准备。

---

## 0. 总览：你要准备 5 样东西

| # | 是什么 | 用途 | 要不要钱 | 必备 |
|---|---|---|---|---|
| 1 | **Supabase** | 数据库（PG+pgvector）+ 账户登录 | 免费够用 | ✅ |
| 2 | **Koyeb** | 后端常驻主机（跑 FastAPI + 周五定时） | 免费额度内，需账号验证 | ✅ |
| 3 | **Vercel** | 前端主机（Next.js） | 免费 | ✅ |
| 4 | **火山方舟 LLM**（kimi-k3） | AI 总结 / 枝干判断 | 按量（极低） | ✅（后端已有，只需轮换 key） |
| 5 | 账号验证（Koyeb） | Koyeb 免费服务需验证身份（通常不需卡） | - | ✅ |

> 域名非必需：Vercel 默认给 `xxx.vercel.app`，Koyeb 给 `xxx.koyeb.app`，先用着，以后再绑自定义域名。

---

## 1. 本地环境准备（先装这些）

| 工具 | 版本 | 用途 | 装 |
|---|---|---|---|
| Python | 3.12 | 跑后端 | `py -3.12 --version` 能输出版本即可 |
| Node.js | ≥20.9 | 跑前端 | https://nodejs.org |
| koyeb CLI（可选） | 最新 | 操作 Koyeb（也可纯网页/GitHub 部署） | https://www.koyeb.com/docs/cli |
| Git | 任意 | 拉代码 | https://git-scm.com |

**后端 venv 重建**（原 `.venv` 是别人机器的 Python 3.14 构建，已损坏）：
```powershell
cd backed
rmdir /s /q .venv
py -3.12 -m venv .venv
.venv\Scripts\pip install -e .
```

---

## 2. Supabase（数据库 + 账户登录）

### 是什么
一个基于 PostgreSQL 的开源后端即服务（BaaS）。一个项目同时给你：关系数据库、pgvector 向量扩展、用户认证（邮箱/密码/OAuth）、对象存储、自动生成的 REST API、Web 控制台。

### 为什么选它不选别的

| 方案 | 能否替 pgvector | 自带 Auth | 免费额度 | 评价 |
|---|---|---|---|---|
| **Supabase** ✅ | ✅ | ✅ 内置 | 500MB DB + 5万 MAU | 一个服务同时解决 DB 和账户系统，零额外认证代码 |
| Neon | ✅ | ❌ 需自建 JWT | 0.5GB + 计算 | 纯 PG 更纯粹，但账户系统要从零写（User 模型+bcrypt+JWT） |
| PlanetScale | ❌ MySQL 无向量 | ❌ | 已取消免费 | 不支持 pgvector，直接出局 |
| VPS/云主机自建 PG | ✅ | ❌ | 要自己运维 | 备份/扩容/安全全自己来，不划算 |

**选 Supabase 的核心理由**：本项目要求 5（账户系统）+ 现有后端用 PG+pgvector。Supabase 一个免费服务把「数据库」和「登录」都包了，账户系统几乎零代码接入（前端调 `supabase.auth.signUp`，后端用 JWT secret 校验 token）。换 Neon 就得多写一套认证。

### 免费额度（以官网为准）
- 500MB 数据库 / 1GB 存储 / 5万月活用户 / 2 个免费项目。本项目数据 <50MB、用户量小，远够用。

### 准备步骤
1. 注册 https://supabase.com（可用 GitHub 登录）。
2. New Project -> 起名 -> 设数据库密码（**记牢**）-> 选区域（建议 Southeast Asia / Northeast Asia，离国内近）。
3. 等 1-2 分钟建好。
4. SQL Editor 执行：`create extension if not exists vector;`
5. （建议本地测试阶段）Authentication > Settings > 关闭「Confirm email」，注册即可登录，不用收验证邮件。

### 你会拿到（记下来，部署要用）
| 凭据 | 在哪拿 | 用在哪 |
|---|---|---|
| `Project URL` | Project Settings > API | 前后端 SUPABASE_URL |
| `anon public key` | Project Settings > API | 前端 NEXT_PUBLIC_SUPABASE_ANON_KEY |
| `service_role key` | Project Settings > API（保密）| 后端（可选，管理用户） |
| `JWT secret` | Project Settings > API > JWT Secret | 后端 SUPABASE_JWT_SECRET（校验登录 token） |
| `DB 连接串` | Project Settings > Database > Connection string > **Transaction pooler**(端口6543) | 后端 DATABASE_URL |

DB 连接串要改成 asyncpg 协议：
```
postgresql+asyncpg://postgres.xxxx:[密码]@aws-0-[区域].pooler.supabase.com:6543/postgres
```

---

## 3. Koyeb（后端常驻主机）

### 是什么
一个全球边缘部署平台，支持 Docker 镜像直接部署，自动 HTTPS、自动给公网域名。类似 Fly.io / Render，但免费层不休眠。

### 为什么选它不选别的

| 方案 | 超时限制 | 常驻/定时 | 免费够用 | 评价 |
|---|---|---|---|---|
| **Koyeb** ✅ | 无（常驻进程） | ✅ 进程内 APScheduler 跑周五0点 | 1 nano（512MB）常驻免费 | 常驻+Docker+定时全满足，免 Fly.io 的信用卡门槛 |
| Vercel Serverless | 免费~10s | ❌ 无常驻进程 | 免费 | 爬虫+AI 要跑几分钟，**超时必失败**；定时也不可靠 |
| Render free | 30s 请求超时 + **15分钟无访问就休眠** | cron 需付费 | 有限 | 休眠会错过周五定时；免费层不可靠 |
| Railway | - | ✅ | 仅 $5 试用额度 | 试用完要付费，非长期免费 |
| Fly.io | 无 | ✅ | 3×256MB | 同样可行，但必须绑信用卡 |
| Oracle/GCP 常驻免费 VM | 无 | ✅ | 1-24GB | 资源多但要自己装系统/Docker，运维量大 |

**选 Koyeb 的核心理由**：后端要干两件 Serverless 干不了的事——① 跑几分钟的爬虫+AI 总结（超 Vercel/Render 超时）；② 每周五 0 点定时（需要常驻进程，休眠就漏）。Koyeb 免费 nano 常驻不睡（512MB，比 Fly.io 的 256MB 宽裕） + 支持 Docker（项目已有 Dockerfile），是同时满足「免费 + 常驻 + 定时」的。且不像 Fly.io 强制绑信用卡。

**备选**：若 Koyeb 不可用，用 Fly.io（需信用卡，部署方式类似）。

### 免费额度
- 1 个 nano 服务：0.1 vCPU / 512MB RAM / 2.5GB 盘，**常驻不睡**。本项目 1 台后端够用。
- 需账号验证（GitHub 连接或邮箱验证，通常不需信用卡；以官网为准）。

### 准备步骤
1. 注册 https://www.koyeb.com（建议 GitHub 登录，后续直接连仓库部署）。
2. 完成账号验证（按平台提示）。
3. （可选）装 CLI：https://www.koyeb.com/docs/cli 。也可纯网页操作，不装 CLI。

### 你会拿到
- 一个 `https://<你起的名>.koyeb.app` 公网地址（部署后生成，自动 HTTPS），作为后端 API 地址。

---

## 4. Vercel（前端主机）

### 是什么
Next.js 母公司做的前端托管平台。推代码自动构建部署，全球 CDN，自动 HTTPS，预览分支。

### 为什么选它不选别的

| 方案 | Next.js 原生支持 | 免费 | 评价 |
|---|---|---|---|
| **Vercel** ✅ | ✅ 母公司，零配置 | 100GB 带宽 + 无限静态 | SSR/ISR/Edge 全支持，最佳 |
| Cloudflare Pages | ✅（兼容） | 免费 | 也好，但 SSR 支持不如 Vercel 原生 |
| Netlify | 部分 | 免费 | 对 Next.js App Router 支持有坑 |
| 自建 | 要自己配 | - | 多余的运维 |

**选 Vercel 的核心理由**：前端就是 Next.js 14（Vercel 自家框架），导入即自动识别、零配置部署，SSR/路由/资源优化全自动。你最初也指定了「部署到 Vercel」。

### 免费额度
- Hobby 免费：100GB/月 带宽、无限静态请求、serverless 函数执行充足。个人项目完全够。

### 准备步骤
1. 注册 https://vercel.com（GitHub 登录）。
2. 把项目代码推到 GitHub（Vercel 从 GitHub 拉代码最省事）。若不想用 GitHub，也可用 Vercel CLI 直接上传 `frontend` 目录。

### 你会拿到
- 一个 `https://<项目名>.vercel.app` 域名（部署后生成）。

---

## 5. 火山方舟 LLM（kimi-k3）

### 是什么
字节火山引擎的大模型推理平台，提供 OpenAI 兼容的 API。后端已配置用 `kimi-k3` 模型做 AI 总结和枝干判断。

### 为什么继续用它不换别的

| 方案 | OpenAI 兼容 | 中文 | 成本 | 评价 |
|---|---|---|---|---|
| **火山方舟 kimi-k3** ✅ | ✅ | ✅ 优秀 | 低 | 后端已接好，零改动 |
| OpenAI 官方 | ✅ | 一般 | 高 + 国内访问受限 | 贵且需代理 |
| 通义千问(Qwen) | ✅ | ✅ | 低 | 合格替代，但要改 base_url/model |
| DeepSeek | ✅ | ✅ | 低 | 合格替代 |

**核心理由**：后端工程师已接好火山方舟 + kimi-k3（`backed/.env` 的 `LLM_BASE_URL`/`LLM_MODEL`），代码用 OpenAI SDK 调用。继续用 = 零改动。唯一要做的是**轮换 key**（当前 key 在 .env 里存在过，视为已泄露）。

### 准备步骤
1. 登录火山方舟控制台 https://www.volcengine.com/product/ark。
2. 找到现有 API Key -> 作废 -> 重新生成一个。
3. 确认模型 `kimi-k3` 可用（或换 doubao/deepseek 等兼容模型，改 `LLM_MODEL` 即可）。
4. 新 key 部署时在 Koyeb 控制台 Environment Variables 设置 `LLM_API_KEY`，**不要写回 .env 提交**。

### 你会拿到
- 一个新的 `LLM_API_KEY`（替换旧的）。

---

## 6. 凭据汇总清单（准备齐全再开始部署）

把下面这张表填满，部署时就照着往环境变量里填：

| 变量 | 值 | 用在哪 |
|---|---|---|
| `DATABASE_URL` | `postgresql+asyncpg://postgres.xxxx:[密码]@aws-0-[区域].pooler.supabase.com:6543/postgres` | 后端 Koyeb 环境变量 / 本地 .env |
| `SUPABASE_URL` | `https://xxxx.supabase.co` | 后端 + 前端 |
| `SUPABASE_ANON_KEY` | `eyJ...`（anon public） | 后端 + 前端 |
| `SUPABASE_JWT_SECRET` | `xxxx...` | 后端（校验登录） |
| `SUPABASE_SERVICE_ROLE_KEY` | `eyJ...`（service_role，保密） | 后端（可选） |
| `LLM_API_KEY` | 轮换后的新 key | 后端 |
| `LLM_MODEL` | `kimi-k3` | 后端 |
| `LLM_BASE_URL` | `https://ark.cn-beijing.volces.com/api/plan/v3` | 后端 |
| `SECRET_KEY` | 自定义随机强密码 | 后端（会话签名） |
| `MONITOR_TOKEN` | 自定义随机字符串 | 后端（访问 /admin/monitor 用 ?key=） |
| `API_CORS_ORIGINS` | `["https://<vercel域名>","http://localhost:3000"]` | 后端 |
| `NEXT_PUBLIC_API_URL` | `https://<koyeb域名>.koyeb.app` | 前端 Vercel |
| `NEXT_PUBLIC_WS_URL` | `wss://<koyeb域名>.koyeb.app/ws/tree` | 前端 Vercel |
| `NEXT_PUBLIC_SUPABASE_URL` | 同 `SUPABASE_URL` | 前端 Vercel |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 同 `SUPABASE_ANON_KEY` | 前端 Vercel |

> 带 `NEXT_PUBLIC_` 前缀的会暴露到浏览器，只能放公开 key（anon key 本就是公开的）；`SERVICE_ROLE`/`JWT_SECRET`/`LLM_API_KEY` 绝不能放前端。

---

## 7. 准备完成自检清单

开始部署前，逐项打勾：

- [ ] 本机 `py -3.12` / `node -v`(≥20) 都能输出版本（koyeb CLI 可选）
- [ ] 后端 `.venv` 已用 3.12 重建并 `pip install -e .` 成功
- [ ] Supabase 项目已建，pgvector 扩展已开
- [ ] Supabase 5 个凭据（URL/anon/service/JWT secret/DB连接串）都已记下
- [ ] Koyeb 已注册、账号已验证、GitHub 已连接（或 CLI 登录）
- [ ] Vercel 已注册，代码已推 GitHub（或准备用 CLI）
- [ ] 火山方舟 key 已轮换，新 key 已记下
- [ ] 上方凭据汇总表已填满

全部打勾后，打开 [DEPLOYMENT.md](./DEPLOYMENT.md) 按步骤部署。

---

## 8. 费用预估

正常运营下**全部在免费额度内**：

| 项 | 用量 | 是否产生费用 |
|---|---|---|
| Vercel | 静态前端，流量小 | 否 |
| Koyeb | 1 台 nano 512MB 常驻 | 否（免费额度内） |
| Supabase | <50MB 数据、少量用户 | 否 |
| 火山方舟 | 每周 ≤10 节点 + 枝干判断 ≈ 几千 token/周 | 极低，可忽略 |

唯一可能触发付费的情况：Koyeb 流量/资源远超免费额度，或 LLM 大量调用。本项目量级不会。

---

*文档版本 1.0 | 2026-07-25 | 配合 [DEPLOYMENT.md](./DEPLOYMENT.md) 使用*
