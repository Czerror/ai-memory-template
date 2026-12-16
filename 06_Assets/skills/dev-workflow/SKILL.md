---
name: dev-workflow
description: 开发、审查、验证和交付代码，追查缺陷、评估变更影响、实测性能或发版。审计和精简代理指令，复盘会话、优化已有技能、排查误触发或漏用，开展消融盲测或分析技能上下文开销。
metadata:
  short-description: "代码开发、审查与交付，代理指令精简、技能优化与消融盲测"
---

# 项目开发与交付、指令与技能优化

主线程依据需求和证据决定技术方案、测试边界、拆票粒度和依赖。只做规划就交付方案或票单。要求实施时，专项技能交回阶段成果，主线程继续到约定终点。发版单独执行。

## 开发模式与交付

先确定用户要的交付物，仓库约定只补充未指定的部分。分支、工单、隔离、门禁、合入和构建参数查当前分支的 `AGENTS.md`。

- **本地**　用户限定本地、无远端或未采用 PR 流程时，规划、票据、证据与交付都留在本地，不访问远端仓库。非 Git 目录先在任务临时目录备份原件，跳过 Git 流程，按规模规划并验证实际产物。
- **远程**　按交付物选择终点。**交付分支**止于核对远端提交。**交给用户审阅**止于提交 PR 并返回链接。**交付已合入的改动**才继续跟踪 CI、合并、同步主目录、按需构建和清理。

## 任务规模与验收

单独审查、审计或调研只读，按指定范围给出结论与证据。实施按改动实质和项目硬性条件分级。达到规模复核阈值时先查风险与依赖。

| 规模 | 判断与实施 | 交付前验证 |
|---|---|---|
| 轻量 | 仅按用户指定改法调整局部参数、名单、模板或文案，逻辑、权限和公开契约不变 | 按仓库要求隔离，核对差异、取值和实际行为。本地交付（含合入）或仅推分支按此验收，提 PR 前补齐双轴审查和封板 |
| 常规 | 普通功能、缺陷修复、局部重构或未触及大型条件的迁移与批量替换。直接实施、定向验证 | Git 项目的最终候选统一双轴审查和封板 |
| 大型 | 命中项目大型条件、变更跨模块契约、公开接口、权限或数据读写约定，或需跨模块设计。按规格拆票实施 | 逐票定向验证。整合后按常规任务验收 |

## 审查依据

报告行为缺陷时，指出可达的触发路径及影响，或说明违反了哪条明确契约。审查新增防护时，核实其是否填补了现有机制未覆盖的缺口。提出防护建议时，说明该缺口。调用路径、并发时序或异常状态存疑时，按[影响半径分析](references/blast-radius.md#执行步骤)核实可达性。

## 按需读取

按场景选读，长文先定位所需章节。

- [规划与实施](references/planning-and-implementation.md)　大型规划、工单、隔离、实施与跨票协作。
- [审查与交付](references/review-and-pr.md)　交付前双轴审查、封板、本地或远程交付及收尾。
- [发版](references/release.md)　准备版本、正式发布、重试或只读核验。

## 专项检查与分析

| 场景 | 参考 |
|---|---|
| 跨模块或小改动的间接影响 | [影响半径](references/blast-radius.md) |
| 复杂类型、判别联合、断言 | [TypeScript 实践](references/typescript-best-practices.md) · [示例](references/typescript-patterns.md) |
| 性能结论、热路径验收 | [基准核查](references/benchmark-checklist.md) |
| 注释与静态检查抑制 | [审查标准](references/no-comments.md) |
| 定位困难、同名冲突或模块边界漂移 | [代码可读性](references/agent-readability.md) |
| 缺陷引入点与行为变更 | [缺陷与回归溯源](references/review-and-pr.md#缺陷与回归溯源) |
| 大型 TypeScript 或 Swift 仓跨模块排查 | `project-structure`，已知文件或符号直接检索 |

## 代理指令与技能优化

| 场景 | 参考 |
|---|---|
| 同类错误反复发生 | [重复错误根治](references/correct.md) |
| 审计或精简代理指令、技能正文 | [去冗余审计](references/no-prose.md) |
| 复盘会话、排查技能漏用或误触发、优化已有技能 | [会话复盘与技能调优](references/reflect.md) |
| 比较指令、提示词或技能改动的实际效果 | [消融盲测](references/eval.md) |
| 统计技能目录上下文开销 | [技能预算](references/skill-budget.md) |

修改本技能后从技能根目录运行 `python -B -X utf8 scripts/selfcheck.py`，核对元数据、编码和链接。

## 协作与工作区

- 按 `subagent-delegation` 分工。主线程负责整合、提交、完整门禁和对外操作。
- 保留用户改动和有意删除的文件。仅在当前分支缺失指令文件、任务明确需要且项目备份相符时恢复。禁用 `reset --hard`、`clean` 和直推集成或发布分支。发版按项目流程同步分支。不启停现役服务。
- 连续任务涉及 `wayfinder`、`to-spec`、`to-tickets` 时按全局加载规则直接读对应 `SKILL.md`。专项设计、原型或诊断按需用 `domain-modeling`、`prototype`、`diagnosing-bugs`，其他专项方法见阶段参考。
- 外部技能缺失时首次说明名称与来源，能满足同一验收标准就继续。交付时列明未采用的规程和安装入口。Matt 的[工程技能](https://github.com/mattpocock/skills/tree/main/skills/engineering)按名称查子目录，另见 [grilling](https://github.com/mattpocock/skills/tree/main/skills/productivity/grilling)。
