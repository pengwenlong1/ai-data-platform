# Spec Delta

## Purpose

提供多用户登录认证与基于角色的访问控制，保证数据中台的敏感能力（数据源管理、问数执行）只被授权角色使用。

## ADDED Requirements

### Requirement: 用户登录
系统 SHALL 支持使用用户名和密码登录，成功后签发 JWT 访问令牌。

#### Scenario: 登录成功
- **WHEN** 用户提交正确的用户名和密码
- **THEN** 系统返回 JWT 令牌和用户信息（用户名、角色）

#### Scenario: 登录失败
- **WHEN** 用户提交错误的用户名或密码
- **THEN** 系统返回 401 且不透露用户名是否存在

### Requirement: 会话鉴权
系统 SHALL 拒绝未携带有效 JWT 的受保护接口请求。

#### Scenario: 无令牌访问
- **WHEN** 未登录用户请求受保护接口
- **THEN** 系统返回 401

#### Scenario: 令牌过期
- **WHEN** 令牌已过期
- **THEN** 系统返回 401 并要求重新登录

### Requirement: 三种角色权限
系统 SHALL 按 admin / analyst / viewer 三种角色控制访问：admin 可管理数据源与用户；analyst 可使用问数与资产功能；viewer 仅可只读访问工作台与资产目录。

#### Scenario: viewer 尝试管理数据源
- **WHEN** viewer 角色调用数据源管理接口
- **THEN** 系统返回 403

#### Scenario: analyst 使用问数
- **WHEN** analyst 角色发起问数请求
- **THEN** 系统允许执行

### Requirement: 用户管理
系统 SHALL 允许 admin 创建、禁用用户并分配角色。

#### Scenario: 创建用户
- **WHEN** admin 提交新用户信息与角色
- **THEN** 系统创建用户且密码不以明文存储

#### Scenario: 禁用用户
- **WHEN** admin 禁用某用户
- **THEN** 该用户后续登录失败
