---
name: dev-workflow
description: 按仓库约定推进分支、worktree、改造拆票、实施验证、PR 前双轴审查、封板、合入与发版。支持单独追溯回归和只读审计技能目录的上下文预算。一般问答、其他只读调研或无需分支和 PR 的轻量本地修改不触发。
metadata:
  short-description: "按阶段推进开发与交付，按需追溯缺陷或只读核算技能目录开销"
---

# 开发与交付

在已授权的阶段内连续推进，只读当前阶段所需的参考。以当前分支的 `AGENTS.md` 确定分支、工单、门禁、合入方式、本地构建和发布手册。外部技能提供专项方法，流程冲突时遵循仓库约定和本技能的分工。

## 按需分析

- 大型 TypeScript 或 Swift 仓库的结构排查、跨模块重构与交接可用 `project-structure`。先缩小范围，再回查源码。已知文件或符号时直接检索。
- 仅追查缺陷来源时读[缺陷与回归溯源](references/review-and-pr.md#缺陷与回归溯源)。仅审计技能上下文成本时读[技能预算审计](references/skill-budget.md)。两者都不启动交付流程。

## 按阶段读取

**轻量任务**　用户指明具体改法，且仅调整局部参数、名单、模板或文案时，先确认执行逻辑、授权边界和公开契约不变。按仓库要求隔离后直接修改，核对差异、取值合法性和受影响的实际行为。满足仓库对当前阶段的要求后即可本地交付或按授权推送未提 PR 的任务分支。仅推送时核对远端提交后停止。

- [规划与实施](references/planning-and-implementation.md)　开工隔离和直接实施读第 3 节。大型改造先分级、定规格和拆票。
- [审查与交付](references/review-and-pr.md)　常规和高风险任务本地封板读第 2 节。提 PR 前双轴审查、封板，之后按阶段跟踪 CI 和合入收尾。
- [发版](references/release.md)　准备版本、正式发布、重试或只读核验。

## 协作与授权

- 简单任务直接处理。复杂任务按 `subagent-delegation` 选择职责，按模块复用成员。主线程保留决策、阻塞项和验证结果，负责集成、提交、完整门禁和对外操作。
- 创建或修改远端工单、推送、提 PR、合并、删分支和发布前分别核对授权。只做已授权的部分，报告停在哪个提交或交付阶段。
- 禁止 `reset --hard`、`clean` 和直推集成或发布分支。发版时仅按已授权的仓库发布流程同步分支。不启停现役服务。保留用户改动和有意删除的文件。仅在当前分支缺少指令文件、任务明确需要且项目备份相符时恢复。

## 外部技能

按全局加载规则查找。可发现的技能按名调用。用户可通过 `/技能名` 手动调用。已授权的连续任务涉及 `wayfinder`、`to-spec`、`to-tickets`、`implement`、`implement-spec` 或 `benchmark-checklist` 时，直接读取对应 `SKILL.md`，不依赖自动触发。

缺失时首次说明技能名与来源，能满足同一验收标准就继续，交付时列明未采用的规程和安装入口。Matt 的[工程技能](https://github.com/mattpocock/skills/tree/main/skills/engineering)按技能名查子目录，另见 [grilling](https://github.com/mattpocock/skills/tree/main/skills/productivity/grilling) 和 pstack 的 [benchmark-checklist](https://github.com/cursor/plugins/tree/main/pstack/skills/benchmark-checklist)。`subagent-delegation` 取自本机共享技能库。
