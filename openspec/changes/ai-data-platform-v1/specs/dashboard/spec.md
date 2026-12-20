# Spec Delta

## Purpose

提供登录后的默认概览页，聚合中台关键状态：数据源与表数量、近期问数与 AI 洞察，并以占位卡片预留指标与质量模块。

## ADDED Requirements

### Requirement: 概览统计
系统 SHALL 展示数据源数量、表数量、近期问数次数等关键统计。

#### Scenario: 加载概览
- **WHEN** 用户登录后进入工作台
- **THEN** 系统返回统计数据并在卡片中展示

### Requirement: 近期问数
系统 SHALL 在工作台展示最近的问数记录摘要。

#### Scenario: 查看近期问数
- **WHEN** 用户进入工作台
- **THEN** 系统列出最近若干条问数的问题与时间

### Requirement: AI 洞察
系统 SHALL 基于元数据与问数记录生成可读洞察摘要。

#### Scenario: 生成洞察
- **WHEN** 用户进入工作台且数据源已采集
- **THEN** 系统展示若干条 AI 生成的洞察

#### Scenario: 无数据时
- **WHEN** 尚无数据源或采集结果为空
- **THEN** 系统展示引导接入数据源的提示，不显示空洞察

### Requirement: 占位模块
系统 SHALL 以占位卡片呈现指标与质量模块入口，标注为后续版本提供。

#### Scenario: 展示占位卡片
- **WHEN** 用户进入工作台
- **THEN** 系统展示"指标""数据质量"占位卡片，不可进入完整功能
