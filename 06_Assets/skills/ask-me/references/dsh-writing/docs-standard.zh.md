# AGENTS.md — 文档标准

本文件规定文档结构、Markdown 文档分层、写作规则和 `verify-doc-budgets` 检查的字数上限。文档放置与验证遵循 [dsh-doc-writing](doc-writing.zh.md)，必写内容和编辑判断遵循 [dsh-prose-standard](prose-standard.zh.md)。[已归档的 doc-tiers Agent Note](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/notes/archived/process/2026-07-04-doc-tiers-and-budgets.md)说明了当初这样规定的原因。

## 文档结构

这些规则适用于写给人看的文档，[Agent Notes](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/notes/README.md) 仍不在适用范围内。[事故复盘（postmortem）](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/postmortem/README.md)是以单次事故为范围的参考文档，按时间顺序记录证据，不按教学步骤展开。文档的主题和在目录树中的位置决定其范围。对自身主题，详略应得当。对直接子项，只介绍用途、职责和总体行为。更细的内容用链接指向负责说明该内容的下级文档。文档类型不会扩大这一范围。参考文档只能对自身主题作详尽说明。测试机制、fixture（测试前置数据）和测试框架 应写在负责说明它们的最下层文档中，上层文档链接到该处。

适用范围内的每份文档都要归为教程或参考文档。教程按步骤引导读者达成目标，每一步只介绍该步所需的内容。参考文档界定可查阅的范围，说明当前行为，不按教学顺序展开。教程和参考内容篇幅都较大时，分开成文。若其中一部分较短，单列小节并标明类型。

写教程前，先在心里按初级、中级或高级评估读者的起点和每个概念的难度。先讲前置知识，再讲依赖它的概念。逐步增加难度，把当前不需要的进阶内容移到后续教程或参考文档。

撰写时先确定文档在目录树中的位置，再划定允许写到的详细程度，选择教程或参考文档。若写教程，按前置关系和难度排列概念。把应由下级文档说明的细节移到对应文档，用指向这些文档的链接替换细节说明。

## 文档分层与事实的唯一归属

每项事实只写在负责说明它的那一层，其他地方链接到该处。

| 层级 | 职责 | 不应包含的内容 |
|---|---|---|
| 根目录 `AGENTS.md` | 常驻指令，即 agent（智能体）每次会话都需要在上下文中看到的规则。每条一至三行，附指向规则出处的链接 | 事件经过、完整示例、特定情境下的操作流程、对链接目标内容的任何复述 |
| 子树 `AGENTS.md`（`packages/`、`docs/`、`.agents/notes/`） | 仅适用于该子树的指令 | 根文件已载明的全仓库规则 |
| [architecture.md](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/architecture.md) | 依次介绍系统组成、核心包、循环、seam 和扩展点。修改 `packages/` 前先读此文 | 类型定义（→ 子系统文档）、各包细节（→ 各包 README）、决策依据（→ Agent Notes）、实现状态标注 |
| [subsystems/](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/subsystems/README.md) | 每个子系统一页参考文档，包含类型定义、语义和自动生成的 Cordis API 文档 | 行为描述（→ architecture.md） |
| [Agent Notes](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/notes/README.md) | 有效的决策记录，说明决策理由、放弃了什么以及必须做哪些验证。`implemented/` 中的记录用现在时描述已发布的实际行为 | 决策落地发布后仍保留的迁移计划、验收任务清单、fixture 使用步骤和规格说明式措辞（“应该……”）。归档记录是冻结的历史资料，绝不能用作现行依据 |
| [defensive-patterns/](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/defensive-patterns/README.md) | 本仓库审查时强制执行的规则，按产物划分。通用缺陷类别占一页，各领域另设专页 | 类型定义和语义（→ 子系统文档）、决策依据（→ Agent Notes）、编写代码的设计规则（→ core-guidelines/） |
| [core-guidelines/](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/core-guidelines/README.md) | 编写代码时遵循的编号设计规则。每个领域一个文件（通用、前端、后端、数据交换、提示词），格式遵循其中的 G.1 条 | 业务领域规则（→ 各包 README、subsystems/、Agent Notes）、针对特定产物的缺陷类别检查（→ defensive-patterns/） |
| [postmortem/](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/postmortem/README.md) | 事故经过。只有这一层可以叙述事故处理经历 | — |
| [持久化变更历史](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/persistence-changes/README.md)和[格式参考](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/persistence-changes/historical-formats/README.md) | 类型变更确认记录、发布版本对比和历史格式的完整 schema | 仅涉及行为的变更、现行运行时约定 |
| [cookbook/](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/cookbook/adding-a-package.md) | 实操手册（cookbook）逐步说明操作，并列出带编号的验证步骤 | 设计依据（→ 各篇指南链接的 Agent Note） |
| [user/](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/user/index.md) | 文档网站发布的产品使用指南 | 自动生成的参考表、贡献者操作流程、决策历史 |
| 包 README | 各包的约定，包括配置、语义、限制、扩展点和[模型体验](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/cookbook/adding-a-package.md#4-write-the-package-readme) | 复述 JSDoc 或自动生成的目录（事件表、工具表），其他包负责的内容 |
| [development.md](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/development.md) | 贡献者环境配置、日常工作流和 CI 概要。按[国际化约定](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/i18n/README.md)维护双语配对文档 | 运行时和版本选择的依据（→ Agent Notes）、容易与 `package.json` 脚本不一致的逐项检查清单 |
| 自动生成的参考文档，包括 [subsystems/](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/subsystems/README.md) 各页的 `cordis-surface` 区域、[Cordis 核心 API 与继承层](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/cordis-api/context.md)、[tool-catalog](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/tool-catalog.md)、[config-catalog](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/config-catalog.md)、[persistence-catalog](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/persistence-catalog.md)、[cli-help](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/cli-help.md) | 英文原文完整列出所有条目，由源码重新生成，文档门禁检查内容是否最新。经审校的中文对应文档遵循[配对流程](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/i18n/README.md#scope-and-exclusions) | 手动编辑自动生成的英文原文或区域。中文对应文档只能通过配对流程更新 |
| skill（技能）目录 `.agents/skills/` | 可复用的工作流和专门的判断标准 | 产品和运行时约定（→ 文档或源码） |

内容归属按以下规则确定。缺陷 → 事故复盘，决策依据 → Agent Notes，操作流程 → 实操手册，类型定义 → 子系统文档，包约定 → README，常驻指令 → 根目录 `AGENTS.md` 并附理由链接，针对特定产物的审查规则 → `defensive-patterns/`，编写代码的设计规则 → `core-guidelines/`。

## 写作规则

- **记录现状。** 历史信息留在提交、PR（Pull Request）、Agent Notes、事故复盘或相应范围的持久化记录中。其他正文说明现行机制，不描述变更或在系列 PR 中的位置。一般性的 Session 格式说明链接到[版本与状态的权威说明](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/session-format-status.md)。特定版本的约定、示例或证据保留版本号。
- **遵循 Agent Note 创建标准。** 机械性或局部修改免写新记录，包括局部 UI 修改。已有相关记录仍须保持准确（见[适用范围](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/notes/README.md#when-to-write-one)）。
- **每段只占一个物理行**（`verify-md-wrap`），使用编辑器自动折行显示。代码块、表格和列表结构保留原格式，代码注释须短于静态检查工具规定的列数上限。
- **围栏式 `ts` 代码块必须能编译**（`doc-typecheck`）。原样粘贴的类型声明及其原始 JSDoc 使用 ` ```ts type-equiv `，去掉实现体的公开类声明使用 ` ```ts public-api `。两者都须在 manifest（元数据清单）中登记，以免与源码不一致（见[具体做法](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/development.md#documenting-types-verbatim-ts-type-equiv)）。
- **改变已记录类型的结构时，须在同一次变更中更新对应的[子系统页面](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/subsystems/README.md)**。`verify-type-equiv` 能发现粘贴内容与源码不一致，无法发现从未写入文档的新类型。类型应写在声明它的包组所对应的页面上（见[页面范围](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/scripts/verify-subsystem-pages.ts)）。
- **配对文档同步更新**。当前 agent 应参照[术语表](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/i18n/terminology.md)，一次完成首次出现处的注释位置调整和重新登记，保留未涉及的原文。`dsh-translate-docs` 仍由用户调用（见[约定](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/i18n/README.md)）。
- **注释和 JSDoc 写明完整约定，不写推理过程记录。** 保留行为、失败情况、时机、归属、语气强度、例外、后果和不易看出的定位信息。删去过程叙述、测试步骤讲解、审查分析和对代码的复述。在原处保留约定，链接到说明理由的文档。详见 [dsh-prose-standard](prose-standard.zh.md)。
- 直接写明执行者和事实（见[参考](prose-standard.zh.md)）。`seam` 一词仅用于已定义的那项能力。写明具体的检查、类型、API、操作或行为，不用“关卡”“词汇表”或“表面”等比喻。

## 字数预算

常驻文档的目标字数和上限（`{ "target", "ceiling" }`）只在 [scripts/doc-budgets.manifest.json](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/scripts/doc-budgets.manifest.json) 中定义。`pnpm run verify-doc-budgets` 会拒绝超出上限、缺失、无效或未分配预算的 `AGENTS.md` 文件。

文档门禁未通过时，依次处理以下三项。

1. **迁移**应由其他层级说明的内容，必要时留一行链接。
2. **精简**应写在这里但还可以写得更短的内容。
3. 只有内容确实需要更多篇幅时，才能**提高**上限。在 PR 中说明 manifest 改动的理由。上限过低属于预算设置错误。

上限只用于限制篇幅，无须以压低上限为目标。字数不超过目标时，至少预留 5% 的余量。超过目标时，保持上限不变，直至通过迁移或精简使字数低于目标。只有调低后仍有余量时才能降低上限。此检查不会自动查找其他常驻文档（如子系统页面和实操手册），这些文档的篇幅由审查把关。

## 冗余和不当表述检查清单

所有文档都要检查以下问题。[dsh-doc-writing](doc-writing.zh.md) 按此清单审计。

- 规则重复。搜索有辨识度的短语，只在一处保留规则，其他地方改为链接。
- 在不允许记录历史的层级叙述历史。陈述当前事实，并链接到相应的历史记录。
- 在正文或图中标注实现状态（“已实现！”“未来会……”）。状态标注容易过时，仓库布局和包 manifest 已体现实现状态。
- 源码或生成器已有权威定义，却仍手动复述目录、JSDoc，或手列测试、包和状态清单。
- 推理过程记录。包括逐步叙述实现过程、证明显而易见的分支、讲解测试步骤或罗列被否决的局部备选方案。保留最终约定或长期有效的理由，删除推导过程。
- 在多个同级方法旁重复说明理由。应只在相应能力或辅助函数处说明一次。
- 段落过长。一个段落包含多条规则，还夹杂括号补充说明。拆分段落，或将细节移到负责说明它的下层文档。
- 过度强调。处处加粗、全用大写字母或反复说“至关重要”，反而无法突出重点。只强调会改变行为的条款。
- `implemented/` 下的 Agent Notes 仍使用规格说明式措辞，如“应该”、迁移计划、验收清单。记录已实施决策的 Agent Note 按[已实施记录编写说明](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/notes/implemented/AGENTS.md)描述现状。

## 仓库引用

引用现有文件时，使用不带行号的相对 Markdown 链接。引用历史信息时，使用标签或 PR 编号。`verify-md-links` 检查本地链接目标，并拒绝行号引用。[引用验证](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/scripts/verify-repository-references.ts)会拒绝受维护文件中含十六进制字母的提交 ID 和不允许使用的组织 URL。为避免与其他数字混淆，检查会忽略纯十进制数字串。
