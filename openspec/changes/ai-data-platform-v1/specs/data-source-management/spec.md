# Spec Delta

## Purpose

管理被中台接管的业务数据源，包括注册、连接测试与凭据安全存储，并为问数和元数据采集提供只读连接。

## ADDED Requirements

### Requirement: 数据源注册
系统 SHALL 允许 admin 注册 MySQL 数据源，包含主机、端口、库名、用户名与密码。

#### Scenario: 注册成功
- **WHEN** admin 提交完整且可连接的 MySQL 配置
- **THEN** 系统保存该数据源并返回数据源标识

#### Scenario: 重复注册
- **WHEN** admin 提交与已有数据源相同主机、端口与库名的配置
- **THEN** 系统拒绝并提示已存在

### Requirement: 连接测试
系统 SHALL 在保存前提供连接测试，校验凭据是否可用。

#### Scenario: 连接成功
- **WHEN** admin 对配置发起连接测试且凭据有效
- **THEN** 系统返回成功及服务器版本信息

#### Scenario: 连接失败
- **WHEN** 凭据无效或网络不可达
- **THEN** 系统返回失败及可读的错误原因，且不保存配置

### Requirement: 凭据安全存储
系统 SHALL 加密存储数据源密码，接口响应 MUST NOT 返回明文密码。

#### Scenario: 查询数据源
- **WHEN** admin 查询数据源列表
- **THEN** 响应中密码字段被掩码或省略

### Requirement: 只读执行连接
系统 SHALL 在问数与元数据采集时使用只读账号建立连接。

#### Scenario: 只读校验
- **WHEN** 中台执行问数 SQL
- **THEN** 所有语句均使用只读连接执行
