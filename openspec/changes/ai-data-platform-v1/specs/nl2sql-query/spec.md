# Spec Delta

## Purpose

让用户用自然语言对已接管的数据源提问，由 LLM 生成只读 SQL，经安全校验后执行并返回表格与图表数据。

## ADDED Requirements

### Requirement: 问数会话
系统 SHALL 支持用户在选定数据源的上下文中发起多轮问数对话，保留会话历史。

#### Scenario: 发起问数
- **WHEN** 用户输入自然语言问题并提交
- **THEN** 系统返回生成的 SQL、执行结果表格与选定的图表类型

#### Scenario: 多轮追问
- **WHEN** 用户在同一会话中继续追问
- **THEN** 系统结合此前上下文生成 SQL

### Requirement: NL2SQL 生成
系统 SHALL 结合所涉表的元数据，通过 LLM 生成 MySQL 兼容的查询 SQL。

#### Scenario: 生成 SQL
- **WHEN** 用户问题可由表结构回答
- **THEN** 系统返回一条 SELECT 语句及数据来源表说明

#### Scenario: 问题无法回答
- **WHEN** 问题与现有表结构无关或信息不足
- **THEN** 系统说明无法回答的原因并给出可用表提示，且不执行 SQL

### Requirement: SQL 安全校验
系统 SHALL 在执行前校验 SQL，仅允许单条只读 SELECT，拒绝写操作、DDL、多语句与未授权表。

#### Scenario: 拒绝写操作
- **WHEN** 生成的 SQL 含 INSERT/UPDATE/DELETE/DROP 等非只读语句
- **THEN** 系统拒绝执行并返回安全提示

#### Scenario: 拒绝多语句
- **WHEN** SQL 含多条以分号分隔的语句
- **THEN** 系统拒绝执行

#### Scenario: 访问白名单外表
- **WHEN** SQL 引用未纳入元数据白名单的表
- **THEN** 系统拒绝执行

### Requirement: 执行限制
系统 SHALL 对问数 SQL 设置执行超时与最大返回行数。

#### Scenario: 超时终止
- **WHEN** SQL 执行超过配置超时
- **THEN** 系统终止执行并返回超时提示

#### Scenario: 行数截断
- **WHEN** 结果超过最大行数
- **THEN** 系统截断结果并标注已截断

### Requirement: 图表推荐
系统 SHALL 根据结果集结构推荐合适的图表类型并返回图表数据。

#### Scenario: 时间序列
- **WHEN** 结果含时间列与数值列
- **THEN** 系统推荐折线图并返回时间序列数据

#### Scenario: 分类对比
- **WHEN** 结果含分类列与数值列
- **THEN** 系统推荐柱状图并返回分类对比数据

### Requirement: 审计记录
系统 SHALL 记录每次问数的问题、生成 SQL、执行状态与耗时。

#### Scenario: 记录问数
- **WHEN** 一次问数执行完成
- **THEN** 系统保存审计条目供后续查询
