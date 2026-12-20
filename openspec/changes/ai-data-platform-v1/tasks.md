# Tasks

## 1. 项目骨架与工程基线

- [ ] 1.1 创建 monorepo 结构 `frontend/`、`backend/`、`docker/`，验证目录树符合 design.md 前端结构；根 README 说明启动方式
- [ ] 1.2 初始化前端工程（Vite + React + TS + Ant Design + ECharts），验证 `npm run dev` 可启动、`npm run build` 通过
- [ ] 1.3 初始化后端工程（FastAPI + SQLAlchemy + PyMySQL + sqlglot + OpenAI SDK），验证 `uvicorn` 可启动、`/health` 返回 200
- [ ] 1.4 编写 `docker-compose.yml`（frontend、backend、nginx、元数据库 MySQL）与 `.env.example`，验证 `docker compose up` 拉起全部服务、健康检查通过
- [ ] 1.5 配置 `.gitignore`（node_modules、.venv、.env、dist、__pycache__）与根 README（架构图、本地启动、环境变量说明），验证 `.env` 与虚拟环境不入 git

## 2. 认证与权限（user-auth）

- [ ] 2.1 实现 users 表模型与初始 admin 种子（密码哈希），验证迁移/建表成功且种子可登录
- [ ] 2.2 实现 `POST /api/auth/login`、`GET /api/auth/me`（JWT 签发与校验），验证错误密码返回 401、正确登录返回令牌
- [ ] 2.3 实现角色依赖注入（admin/analyst/viewer），验证 viewer 访问数据源管理返回 403
- [ ] 2.4 实现用户管理接口 `GET/POST/PATCH /api/users`（admin 专用），验证创建用户后密码不以明文存储
- [ ] 2.5 前端登录页 + JWT 拦截器 + 路由守卫 + 菜单按角色渲染，验证未登录跳登录页、viewer 看不到管理菜单

## 3. 数据源管理（data-source-management）

- [ ] 3.1 实现 data_sources 表与凭据加密存储（对称加密），验证查询接口不返回明文密码
- [ ] 3.2 实现数据源注册与重复校验 `GET/POST /api/sources`，验证重复主机+端口+库名被拒
- [ ] 3.3 实现 `POST /api/sources/test` 连接测试，验证有效凭据返回版本、无效凭据返回可读错误且不保存
- [ ] 3.4 前端数据源管理页（列表、新增、测试连接），验证表单提交与错误提示正常

## 4. 元数据采集与资产目录（metadata-catalog）

- [ ] 4.1 实现 meta_tables / meta_columns 表与采集逻辑 `POST /api/sources/{id}/collect`，验证采集后表与字段落库
- [ ] 4.2 采集失败不覆盖既有元数据，验证不可达数据源触发失败记录且旧数据保留
- [ ] 4.3 实现 `GET /api/catalog/tables`（搜索 + 分页）与 `GET /api/catalog/tables/{id}`（字段/样例/AI摘要），验证搜索结果与分页正确
- [ ] 4.4 实现样例数据预览的只读、限行与敏感字段排除，验证返回行数不超上限
- [ ] 4.5 实现 AI 表摘要生成与降级，验证 LLM 不可用时仍返回字段与样例、摘要标记不可用
- [ ] 4.6 前端资产页（数据源树、表列表、表详情抽屉），验证浏览、搜索、详情展示正常，空状态有接入引导

## 5. 问数管线（nl2sql-query）

- [ ] 5.1 实现 LLM 客户端适配层（DeepSeek OpenAI 兼容），验证可用 mock 与真实 Key 两种模式切换
- [ ] 5.2 实现 prompt 组装（schema DDL + few-shot + 相关问题选表），验证生成 SQL 返回可解析
- [ ] 5.3 实现 SQL Guard（sqlglot 解析）：单语句、仅 SELECT、表白名单、禁危险函数，验证写操作/多语句/白名单外表均被拒并返回安全提示
- [ ] 5.4 实现只读执行器（超时 + 行数上限 + 截断标注），验证超时终止与结果截断
- [ ] 5.5 实现图表推荐与 chart_data 组织，验证时间序列返回折线、分类对比返回柱状
- [ ] 5.6 实现问数会话与消息持久化（`query_sessions`/`query_messages`）及审计记录，验证每次问数生成审计条目
- [ ] 5.7 实现 `POST /api/query`、会话列表与详情接口，验证多轮追问带上下文
- [ ] 5.8 前端问数页（对话窗、结果表格、SQL 溯源、图表卡），验证完整问答闭环

## 6. 工作台（dashboard）

- [ ] 6.1 实现 `GET /api/dashboard/summary`（数据源/表数量、近期问数、AI 洞察），验证空数据时返回引导状态
- [ ] 6.2 前端工作台页（统计卡、AI 洞察、近期问数、指标/质量占位卡），验证卡片渲染与模块间跳转
- [ ] 6.3 打通三模块互跳（工作台→资产、资产→问数、问数结果→来源表），验证跳转链路

## 7. 集成与上线准备

- [ ] 7.1 端到端联调：接入真实 MySQL 业务库样例表，走通"注册数据源→采集→问数→出图"，验证全链路可用
- [ ] 7.2 安全复核：确认只读执行、凭据不回显、Guard 拦截、审计落地，验证 `openspec validate` 通过
- [ ] 7.3 完成 README 部署说明与 `.env.example` 全字段注释，验证按文档可从零启动
- [ ] 7.4 确认仓库可见性并向用户索取 `gh auth login` 后推送到 GitHub `pengwenlong1/ai-data-platform`

## Workflow follow-up

- 归档本 change：`openspec archive ai-data-platform-v1`（依赖项目评审通过）
- 二期候选：指标定义中心、数据质量规则引擎、多数据源方言、部门级权限
