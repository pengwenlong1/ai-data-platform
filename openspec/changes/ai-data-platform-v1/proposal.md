# Proposal

## Why

用户希望从零搭建一个可真实运行的 AI 数据中台上线项目（作品集 + 实际使用），核心亮点是"用自然语言问数据"。目前仓库为空，需要一次性完成从技术选型、架构设计到可部署版本的完整规划。

## What Changes

- 新建前端应用：React + Vite + TypeScript + Ant Design + ECharts，包含三个一级模块：
  - **智能工作台**（登录默认页）：概览卡片、AI 洞察、推荐看板；指标/质量仅做占位卡片（二期深化）。
  - **智能问数**：对话式 NL2SQL、自动选图、SQL 溯源展示、执行结果表格。
  - **数据资产目录**：数据源树、表列表、表详情（字段、样例数据、AI 摘要）。
- 新建后端服务：FastAPI + Python，提供认证、数据源管理、元数据采集、NL2SQL、工作台聚合 API。
- 接入 DeepSeek API（OpenAI 兼容接口）做自然语言转 SQL。
- 双 MySQL 分层：一个被接管的**业务库**（问数目标，只读账号，表结构后续由用户建立）、一个**中台元数据库**（用户、数据源配置、问数会话、审计日志）。
- 多用户认证与三角色权限：admin（管数据源与用户）/ analyst（问数 + 资产查看）/ viewer（只读看板与资产）。
- Docker Compose 本机一键启动（前端 + 后端 + 元数据库），预留云服务器部署路径。
- 上传至 GitHub 仓库 `pengwenlong1/ai-data-platform`。

非目标（v1 不做）：指标定义中心完整实现、数据质量规则引擎、多数据源方言（本期仅 MySQL）、部门级数据域权限、Spark/Hive 大数据栈。

## Capabilities

### New Capabilities

- `user-auth`：登录认证（JWT）、用户管理、三角色（admin/analyst/viewer）权限控制。
- `data-source-management`：数据源注册、连接测试、凭据加密存储；问数执行使用只读连接。
- `metadata-catalog`：元数据采集（库/表/字段）、表列表与详情、AI 生成表摘要、样例数据预览。
- `nl2sql-query`：自然语言问数会话、LLM 生成 SQL、SQL 安全校验（只读、白名单表）、执行与结果返回、图表数据组织。
- `dashboard`：工作台聚合视图，含数据源/表数量概览、近期问数、AI 洞察卡片与占位指标/质量卡片。

### Modified Capabilities

（无，全新项目）

## Impact

- 代码：全新前端（`frontend/`）与后端（`backend/`）目录结构。
- 依赖：React、Vite、Ant Design、ECharts、FastAPI、SQLAlchemy、PyMySQL、OpenAI SDK（DeepSeek 兼容）、Docker Compose。
- 外部系统：DeepSeek API（需 API Key，经 `.env` 注入）；用户业务 MySQL（只读账号）；中台元数据库 MySQL。
- 安全：凭据加密存储、LLM 不接触明文凭据、SQL 仅允许 SELECT、表/库白名单、执行超时与行数限制、审计日志。
