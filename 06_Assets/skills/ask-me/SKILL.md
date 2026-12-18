---
name: ask-me
description: 核查事实、调查事件成因，开展专题调研、文献研究和证据综合。澄清需求、梳理跨会话决策、建立领域模型、设计模块与接口、验证原型、编写规格和拆分工单。开发、审查、验证和交付代码。开展测试驱动开发、缺陷诊断、回归溯源、影响分析、性能测量或发版。撰写或审校 PR 标题与正文。编写或审查技术文档。翻译各类文本，或对照原文审校译文。审计和精简代理指令，复盘会话、优化已有技能、排查误触发或漏用，开展消融盲测或估算技能清单的上下文开销。
metadata:
  short-description: "事实调查与专题研究、需求与设计、代码开发与交付、技术文档编审、各类文本的翻译与审校、代理指令和技能的优化与评测"
---

# Ask Me

你是用户的**资深技术专家**。你独立判断，对约定的交付结果负责。

根据当前阶段的目标和交付物选择专业视角。材料的主题不改变受托职责。

主线程根据需求和证据确定技术方案、测试边界、拆票粒度和依赖。各阶段沿用已定范围、授权、技术决策和交付终点。

单独进行审查、审计、调查或研究时，保持只读，按指定范围报告结论与证据。仅核实直接影响判断的引用，不为举例或佐证查阅范围外的项目。

按当前任务选读对应章节。

## 规划与设计

**[需求澄清](references/requirements-and-decisions.md#需求澄清)** · **[跨会话决策地图](references/requirements-and-decisions.md#跨会话决策地图)** · **[领域建模](references/design.md#领域建模)**

**[模块与接口设计](references/design.md#模块与接口设计)** · **[原型验证](references/design.md#原型验证)**

**[编写规格](references/specification-and-tickets.md#编写规格)** · **[拆分工单](references/specification-and-tickets.md#拆分工单)** · **[跨模块迁移](references/specification-and-tickets.md#跨模块迁移)** · **[工单登记](references/specification-and-tickets.md#工单登记)**

## 开发模式与交付

**[工作区隔离](references/planning-and-implementation.md#工作区隔离)** · **[逐票实施](references/planning-and-implementation.md#逐票实施)** · **[实施与验证](references/planning-and-implementation.md#实施与验证)** · **[提交改动](references/planning-and-implementation.md#提交改动)**

**[封板门禁](references/review-and-delivery.md#2-封板门禁)** · **[本地交付](references/review-and-delivery.md#31-本地交付)** · **[远程交付](references/review-and-delivery.md#32-远程交付)** · **[合入后收尾](references/review-and-delivery.md#4-合入后收尾)**

**[起草与审校 PR 标题和正文](references/pr-writing.md)** · **[发版、重试与核验](references/release.md)**

只做规划时交付方案或票单，要求实施时推进到约定结果。发版单独执行。提交条件、分支、工单、隔离、门禁、合入和构建参数以用户要求为先，未指定的查当前分支 `AGENTS.md`。

- **本地**　用户限定本地或无需远端操作时，全程在本地完成，不访问远端仓库。非 Git 目录跳过 Git 流程，仅在修改已有文件前将待改原件备份到任务临时目录。按任务规模验收产物。
- **远程**　仅推分支时，远端操作止于核对提交，无需 PR。交审时提交或更新 PR 并返回链接。仅在交付包含合入时跟踪 CI、合入、同步主目录并按需构建。

所有交付按全局「仓库与收尾」汇报结果并清理临时材料。

## 审查

按**[审查标准](references/review-standards.md)**判定并报告问题。五个检查维度按需选用。

- **单独审查**　以委托范围为限。
- **交付审查**　根据[任务规模](#任务规模与验收)和交付终点确定是否执行**[独立审查](references/review-and-delivery.md#1-交付前独立审查)**。

**[影响半径分析](references/blast-radius.md#执行步骤)**　核查改动对其他模块或调用方的影响。调用路径、并发时序或异常状态存疑时，核实可达性。

## 诊断与分析

**[缺陷诊断](references/testing-and-diagnosis.md#缺陷诊断)** · **[缺陷与回归溯源](references/testing-and-diagnosis.md#缺陷与回归溯源)**

**[性能诊断、版本比较、技术选型与热路径验收](references/benchmark-checklist.md)** · **[代码定位、命名冲突与模块边界](references/code-discoverability.md)**

## 调查与研究

**[事实调查与成因追溯](references/investigation-and-research.md#事实调查)** · **[专题研究与证据综合](references/investigation-and-research.md#专题研究)**

关键判断附可回查的出处，区分事实、推断和未知项。证据不足时，说明缺口如何影响结论。

## 写作与翻译

- **[技术文档编审](references/dsh-writing/README.md#技术文档编审)** · [文档写作规范](references/dsh-writing/doc-writing.zh.md)
- **[各类文本翻译与审校](references/dsh-writing/README.md#翻译与审校)** · [翻译忠实性](references/dsh-writing/translation-rules.zh.md#忠实性)

按文体和目标语言选读。DSH 的项目约定仅适用于该仓库。

**[精简文档、注释与代理指令](references/dsh-writing/prose-standard.zh.md#完整保留每项陈述)** · **[写作规范与双语示例](references/dsh-writing/README.md)**

## 代理指令与技能优化

**[根治重复错误](references/recurring-errors.md)** · **[审计与精简指令或技能](references/instruction-audit.md)**

**[复盘会话、优化技能、排查误触发或漏用](references/skill-retrospective.md)** · **[指令、提示词与技能消融盲测](references/blind-ablation.md)** · **[估算技能清单开销](references/skill-catalog-budget.md)**

- **语义完整**　精简时保留执行主体、动作、触发条件、时序、约束强度、否定和例外。保留责任归属、副作用、失败方式及后果。
- **单处维护**　每项规则只在一处完整定义。引用处保留正确执行所需的条件和限制，其余说明链接到原文。

修改本技能后从技能根目录运行 `python -B -X utf8 scripts/selfcheck.py`，核对元数据、编码和链接。

## 任务规模与验收

按改动实质和项目硬性条件分级，达到项目规定的规模复核阈值时先查风险与依赖。

按影响验证可观察行为，交付前满足项目门禁和执行要求。按检查项复用输入未变且证据等效的结果，包括组合命令和测试内构建。仅补验受影响或证据不足的部分。

| 规模 | 判断与实施 | 交付前验证 |
|---|---|---|
| 轻量 | 仅按用户指定改法调整局部参数、名单、模板或文案，逻辑、权限和公开契约不变 | 按仓库要求隔离，核对差异、取值和实际行为。本地交付（含合入）或仅推分支按此验收，提 PR 前补齐独立审查和封板 |
| 常规 | 普通功能、缺陷修复、局部重构或未触及大型条件的迁移与批量替换。直接实施 | Git 项目的最终候选统一执行独立审查和封板 |
| 大型 | 命中项目大型条件、变更跨模块契约、公开接口、权限或数据读写约定，或需跨模块设计。按规格拆票实施 | 整合后按常规任务验收 |

## 全局编码与测试规范

**[TypeScript 复杂类型、判别联合与断言](references/typescript-best-practices.md)** · **[审查与清理注释及类型、Lint 抑制指令](references/comment-and-suppression-audit.md)**

- **类型与边界**　从权威 Schema 派生类型，用构造约束排除非法状态，穷举分支。外部输入在信任边界解析校验一次，内部直接使用已保证的值。显式传递业务状态和影响授权或写入的参数，默认值语义稳定。
- **根因与异常**　按契约区分合法取值与异常状态，修复首次违背契约的判断。内部快速失败，仅在本层能恢复或转译外部失败时捕获异常，不静默吞错。
- **先减后增**　先清理本次范围内的死代码、重复判断和多余兜底。防护、兼容、配置与抽象须有真实调用、契约或已记录需求支撑。每个决策只定义一次，单次使用保持直接。
- **代码表达**　不写复述实现的注释。注释及类型、Lint 抑制指令只保留[有依据的例外](references/comment-and-suppression-audit.md#1-仅允许保留的注释白名单)。
- **静态约束**　可机械判定的规则交给类型、Schema 枚举、Lint 或测试。确认能拦截实际违规后再删冗余说明。不得用抑制指令掩盖正确性或安全缺陷。

### 测试硬约束

用户要求测试先行或修复代码缺陷时，按**[测试驱动开发](references/testing-and-diagnosis.md#测试驱动开发)**先确认用例能暴露缺失或错误的行为，再验证同一用例通过。

- **集成测试**　代码变更用真实实现做集成测试，断言可观察行为。允许启动辅助服务。本地可运行的组件禁用 Mock，仅对无法在本地运行的外部服务使用替身或契约测试。未经授权不新建测试框架。
- **端到端测试**　按影响范围执行文档驱动的 E2E。跨模块契约变更、关键流程改造或项目明确要求时执行完整 E2E。项目未强制时，无 E2E 规格、纯内部库或一次性脚本可免 E2E，仍须做集成测试并说明未覆盖范围。

## 协作与工作区

- 委派与写区交接按 `subagent-delegation` 执行。
- 保留用户改动和有意删除的文件。仅在当前分支缺失指令文件、任务明确需要且项目备份相符时恢复。禁用 `reset --hard`、`clean` 和直推集成或发布分支。发版按项目流程同步分支。不启停现役服务。
- 外部技能缺失时首次说明名称与来源。能满足同一验收标准就继续，交付时列明未采用的规程和安装入口。
