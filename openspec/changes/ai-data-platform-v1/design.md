# Design

## Context

全新项目，仓库 `pengwenlong1/ai-data-platform`，从零搭建可真实运行的 AI 数据中台。已确认决策：

- 前端：React + Vite + TypeScript + Ant Design + ECharts
- 后端：FastAPI + Python
- 数据源：MySQL（v1 仅 MySQL 方言），业务库表结构由用户后续建立
- LLM：DeepSeek API（OpenAI 兼容接口）
- 部署：Docker Compose 本机先跑通，预留云服务器路径
- 认证：多用户 JWT，三角色 admin / analyst / viewer
- v1 范围：工作台、问数、资产三模块；指标/质量仅占位卡片

## Goals / Non-Goals

**Goals**
- 三个模块（工作台、问数、资产）形成互相穿透的完整闭环。
- 问数走通"自然语言 → LLM 生成 SQL → 安全校验 → 只读执行 → 图表"全链路。
- 单一 `docker compose up` 在本机拉起完整栈。
- 权限模型能在 API 层强制，而非仅前端隐藏。

**Non-Goals**
- v1 不支持 MySQL 以外的数据源方言。
- 不做指标定义中心与数据质量规则引擎的完整功能（仅占位）。
- 不做部门/数据域级行列权限（二期）。
- 不做高可用、集群、多租户隔离。

## Architecture

```
+---------------------------------------------------------------+
|                      浏览器 (React SPA)                        |
|   工作台 / 问数 / 资产   Ant Design + ECharts                   |
+-----------------------------+---------------------------------+
                              | HTTPS / JSON, Bearer JWT
                              v
+---------------------------------------------------------------+
|                     Nginx (静态托管 + 反代)                     |
+-----------------------------+---------------------------------+
                              |
                              v
+---------------------------------------------------------------+
|                     FastAPI 后端                                |
|  +-------------+ +-------------+ +----------------------------+ |
|  | auth        | | sources     | | query (NL2SQL)             | |
|  | users/roles | | metadata    | | sql-guard + executor       | |
|  |             | | catalog     | | llm-client (DeepSeek)      | |
|  | dashboard   | |             | |                            | |
|  +------+------+ +------+------+ +-------------+--------------+ |
+---------|---------------|----------------------|-----------------+
          |               |                      |
          v               v                      v
  +---------------+ +-------------------+  +---------------------+
  | 中台元数据库   | | 元数据缓存(同库)    |  | 被接管业务 MySQL     |
  | users/sources | | tables/columns    |  | (只读账号, 用户建表)  |
  | sessions/audit| | AI summaries      |  |                     |
  +---------------+ +-------------------+  +---------------------+
                              |
                              v
                      +----------------+
                      | DeepSeek API   |
                      +----------------+
```

关键点：**中台元数据库**与**业务库**分离。业务库以只读账号接入，问数 SQL 只在其上执行。

## 数据模型（中台元数据库）

```
users          id, username, password_hash, role(admin|analyst|viewer), is_active, created_at
data_sources   id, name, host, port, database, username, password_enc, status, created_at
               -- password_enc 用密钥对称加密，响应不回传
meta_tables    id, source_id, table_name, row_estimate, comment, ai_summary, collected_at
               UNIQUE(source_id, table_name)
meta_columns   id, table_id, column_name, data_type, comment, ordinal
query_sessions id, user_id, title, source_id, created_at
query_messages id, session_id, role(user|assistant), question, generated_sql, chart_type,
               result_meta(json), status, latency_ms, created_at
audit_logs     id, user_id, action, detail(json), created_at
```

## API 边界（按模块）

```
POST /api/auth/login            登录, 返回 JWT
GET  /api/auth/me               当前用户
GET/POST/PATCH /api/users       admin 用户管理
GET/POST /api/sources           数据源列表/注册
POST /api/sources/test          连接测试
POST /api/sources/{id}/collect  触发元数据采集
GET  /api/catalog/tables        表列表(搜索/分页)
GET  /api/catalog/tables/{id}   表详情(字段/样例/AI摘要)
POST /api/query                 问数(生成SQL+执行+图表数据)
GET  /api/query/sessions        会话列表
GET  /api/query/sessions/{id}   会话消息
GET  /api/dashboard/summary     工作台聚合
```

## 问数管线（核心）

```
用户问题
   |
   v
[1] 取相关表元数据(按问题选表/全量注入+上下文裁剪)
   |
   v
[2] 组装 prompt(schema DDL + few-shot) --> DeepSeek -> 候选 SQL
   |
   v
[3] SQL Guard: 解析 AST -> 仅单条 SELECT / 无写操作DDL / 表在白名单
   |
   +-- 不通过 --> 返回安全提示, 不执行
   v 通过
[4] 只读连接执行(超时 + LIMIT 上限) -> 结果集
   |
   v
[5] 结果结构推断图表类型 -> 返回 {sql, rows, chart_type, chart_data}
   |
   v
[6] 落审计(query_messages / audit_logs)
```

SQL Guard 用 `sqlglot` 解析（MySQL 方言）而非正则，避免正则漏判；校验：单语句、语句类型 SELECT、表名 ∈ 白名单、禁止 `INTO OUTFILE`/`LOAD_FILE` 等危险函数。

## 权限矩阵

```
能力             admin   analyst   viewer
数据源管理         Y        -        -
用户管理           Y        -        -
触发元数据采集      Y        -        -
问数               Y        Y        -
资产浏览           Y        Y        Y
工作台             Y        Y        Y
```

API 层用 FastAPI 依赖注入做角色校验，权限不足返回 403。

## 前端结构

```
frontend/src/
  app/           路由、主题、布局(侧边导航+顶栏)
  modules/
    dashboard/   工作台: 概览卡/AI洞察/占位卡
    query/       问数: 对话窗/图表卡/SQL溯源
    catalog/     资产: 数据源树/表列表/表详情
    auth/        登录
  shared/        api client(axios+JWT拦截)、类型、通用组件
```

路由守卫按角色控制菜单可见性与页面访问。

## 关键决策与取舍

- **元数据库与业务库分离**：便于多数据源扩展、安全隔离，是真实中台的标准做法。
- **sqlglot 而非正则做 SQL 校验**：正则易被绕过，AST 解析可判定语句类型与表引用。
- **样例数据与问数执行走只读账号**：即使 Guard 有漏网，数据库层也只读。
- **DeepSeek 而非本地模型**：中文 SQL 生成效果好、成本低；未来可替换 LLM 客户端适配层。
- **Docker Compose 本机优先**：先把"能跑通"做实，云部署只是换 compose 变量与 Nginx 证书。

## Risks / Trade-offs

- LLM 生成错误 SQL：靠 Guard + 只读账号 + 超时兜底；失败给用户可读反馈而非报错栈。
- 元数据全量注入 prompt 可能超上下文：按问题相关性裁剪表，必要时分步。
- 凭据加密密钥管理：`.env` 注入，不入库不入 git；泄漏风险需文档提示轮换。
- 业务库表未建时资产页为空：工作台与资产页需空状态引导。

## Migration Plan

全新项目，无迁移。回滚 = 删除 `frontend/`、`backend/`、`docker-compose.yml` 等本次新增文件。

## Open Questions

- 业务库演示数据：用户后续自建，暂不预置种子脚本。
- 持久化存储与 Nginx 证书：本机阶段用 Compose 卷与自签/关闭 HTTPS，上云再补。

## Resolved Decisions

- **仓库公开**（2026-12-16 用户确认）：`pengwenlong1/ai-data-platform` 为公开仓库。
  README 可完整展示架构与启动方式；示例数据与截图不包含真实凭据、业务库名或主机地址；
  `.env` 一律 gitignore，仅提交 `.env.example`。
