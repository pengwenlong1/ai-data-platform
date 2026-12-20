# 治理与 SQL 工作区设计笔记

治理对象首先是资产、指标和每次查询。以“按地区统计近七天销售额”为例，先确定订单表是否可用，再确认实付金额与支付时间的定义，随后生成可编辑的查询，最后记录实际执行的版本。生成后修改代码时应清空旧结果并重新检查。

## GitHub 参考与取舍

|参考项目|借鉴的机制|本项目决策|
|---|---|---|
|[OpenMetadata](https://github.com/open-metadata/OpenMetadata) · [术语与分类](https://github.com/open-metadata/OpenMetadataStandards/blob/main/docs/governance/overview.md)|业务术语、分类|展示订单粒度、责任人和敏感字段，后续给指标定义加版本|
|[Apache Atlas](https://github.com/apache/atlas/blob/master/docs/src/documents/Overview.md)|元数据分类和治理|用户编号仅可去重计数，后续根据标签统一下发策略|
|[DataHub](https://github.com/datahub-project/datahub/blob/master/docs/features/feature-guides/lineage.md)|上下游依赖|先展示预设的字段到指标关系，后续追踪看板影响范围|
|[Great Expectations](https://github.com/great-expectations/great_expectations)|可验证的数据质量期望|对订单样例库实际扫描，异常时阻止工作区执行|
|[WrenAI](https://github.com/Canner/WrenAI)|通过语义上下文生成 SQL|问数和编辑器复用四项指标表达式，下一步为模型提供授权后的口径和表关系|
|[CloudBeaver](https://github.com/dbeaver/cloudbeaver/wiki/SQL-Editor)|脚本编辑区和结果区|编辑器与结果分开，保留草稿与执行记录|
|[Apache Superset](https://github.com/apache/superset)|SQL 探索与可视化|从问数带入 SQL，后续考虑把自定义查询发布为受管数据集|
|[Bytebase](https://github.com/bytebase/bytebase)|数据库访问与变更治理|区分提示和阻断，生产环境由服务端校验身份与权限|
|[SQLGlot](https://github.com/tobymao/sqlglot)|解析 SQL 语法树|后端解析 MySQL 查询，解析作用域和字段来源，无法判定则拒绝|
|[SQLFluff](https://github.com/sqlfluff/sqlfluff)|方言检查与格式化|后续提供独立的可读性建议，不用格式检查做授权|
|[OpenLineage](https://github.com/OpenLineage/OpenLineage)|任务、运行和数据集事件|后续用运行 ID 关联用户问题、指标版本、实际 SQL 与上下游资产|

## 原型边界

这里只实现浏览器内演示。SQLite 内存库由与问数相同的聚合样例展开，订单编号和用户编号均为合成值。支持单表 SELECT 子集，别名用 value。生成器仅匹配演示问题。支付口径提醒、字段识别和查询限制采用文本规则，存在误报与漏报。数据质量检查只覆盖样例库，认证开关只对当前浏览器生效。最近 50 条操作保存在本地，包含 SQL 文本，请勿输入真实敏感数据。

## 连接业务库前

1. 由服务端按身份过滤元数据，生成器只接收已授权的表、字段和指标定义。认证状态与质量报告绑定到资产版本。
2. 对问数、手写 SQL、重跑历史、看板刷新使用同一个执行入口。解析最终 SQL，核对列级权限、敏感聚合、函数与语句类型，再用只读账号执行，限制耗时和行数。
3. 分离保存的脚本与审计事件。服务端记录策略版本、执行者、时间、来源、结果行数与失败原因。访问历史结果时重新授权。
4. 对暂停认证、质量异常、跨表查询和敏感字段间接引用做回归测试。未完成以上工作前不接真实数据。
