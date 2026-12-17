---
name: dsh-doc-writing
description: 创建、重组、审阅、审计或迁移 DeepSeek Harness 的 Markdown 文档、包 README 和文档网站。按读者需求组织层级，按文档类型设置 YAML 元数据，保持双语逐行对齐，用摘要和目录引导阅读，从用户用法逐步深入到开发细节，实际执行操作以核实事实，并运行仓库验证。适用于新建或修订 DSH 文档、整理文档目录树、审计文档质量和管理篇幅预算、发布网站页面，以及调整双语文档结构。
---

# DeepSeek Harness 文档

## 摘要

DeepSeek Harness 文档规范要求每个页面都便于检索、新手能读懂，且内容足够精确，能满足 agent（智能体）和维护者的需要。文档网站须始终由仓库中的 Markdown 生成，并经过测试。先遵循仓库各级 `AGENTS.md` 和实际执行的门禁，再按本流程处理文档类型对应的元数据、逐层展开的细节、逐行对齐的双语页面、文档集审计和网站发布。每项事实只由一处负责维护。源码、测试、自动生成的目录、包 README、指南、Agent Notes 和临时笔记各自维护所负责的事实。格式参照 `session-persistence-jsonl` 的中英文 README。

## 目录

- [工作流](#工作流)
- [通过实测核查事实](#通过实测核查事实)
- [文档类型体系与模板](#文档类型体系与模板)
- [行文规则](#行文规则)
- [质量标准](#质量标准)
- [审计文档集](#审计文档集)
- [字数预算](#字数预算)
- [网站发布](#网站发布)
- [详细参考](#详细参考)
- [验证](#验证)
- [开发备注](#开发备注)

## 工作流

对所要求的每个范围依次执行以下步骤。让读者常用的阅读路径保持简短，但不要仅为减少字数而删去失败情形、维护归属、限制或其他必需的约定内容。

1. 阅读仓库根目录及适用子目录下的 `AGENTS.md`、[文档规范](docs-standard.zh.md)、目标页面、相关源码和测试、负责维护导航的文件及双语配对记录。
2. 按页面的一项主要用途和一类主要读者归类。可选类型有产品快速入门、面向用户的操作指南、贡献者教程、架构概览、包或子系统参考、自动生成的参考文档、agent 指令、决策记录和临时笔记。
3. 将页面放在离其维护主体最近的位置。包约定与包代码放在一起。跨包学习资料、用户文档、开发者文档、架构文档、讨论材料和有时效的临时资料放在 `docs/`。
4. 动笔写细节前，先明确读者的初始状态、可观察的结果、可能遇到的失败、恢复方法，以及下一步值得深入了解的内容。
5. 添加或修订 YAML 元数据，为 `kind` 赋值，使其对应的模板符合本文档的用途。然后在文档类型允许的范围内，依次写 `Summary`、`Table of Contents`、面向用户的内容、面向开发者的内容、可选的 `Further Exploration`，最后写 `Dev Note`。
6. 同步更新对侧文件。标题、列表、表格、代码、链接、前置元数据布局和物理行数均须对齐。
7. 对照代码、测试、生成器、包元数据或当前有效的决策依据，逐条核实陈述，并按下文的事实核查流程执行页面要求的操作。先更新权威来源，再更新任何衍生产物。
8. 先运行专项检查，再依次运行 `pnpm run test:docs`、`pnpm run doc-sync`、`pnpm run lint` 和 `git diff --check`。重新通读全部差异，先核对正确性，再检查行文是否简洁、是否符合仓库惯例。

## 通过实测核查事实

文档描述产品当前的行为。关于操作的陈述，唯一可采信的依据是实际执行的结果。每篇新文档和每个涉及操作、命令、默认值、错误或平台差异的新段落都必须遵循本流程。

1. **写安装说明前先确定对象的类型。** 以事实为准，切勿凭文件夹名称判断。查阅 `package.json`，确认是否声明了 `dsh.bundle.patch`，再查看入口文件，判断是否符合插件形式（导出 `apply` 或默认导出服务的是插件，仅提供普通模块 API 的是库）。捆绑包用 `dsh plugin --profile <name> add <package>` 安装，只有对这类包执行该命令才会激活 profile 层。插件通过 `cordis.yml` 中的一条配置挂载。库作为依赖项使用，没有独立的安装途径。库和捆绑包等特殊类型的包各有专用的 README 模板，绝不能套用含有不适用安装说明的插件 README。
2. **在当前检出的代码上实际执行文档提到的每项操作。** 严格按文档将展示的形式运行每条 CLI（命令行界面）命令、每段配置，以及每个 profile 或补丁示例。只记录实际观察到的结果，包括原样输出、警告和失败方式。如果某项陈述依赖你没有的密钥或无法访问的网络，须说明情况并指明由谁负责验证，不得断言其行为。
3. **删去无法复现的内容。** 绝不能凭记忆、类比或相邻包的 README 照搬命令、字段、默认值或行为。陈述无法复现时，修正陈述，保留测试原样。
4. **对照最新的 master 核查旧文档。** 修订已有页面前，运行 `git fetch origin`，将相关章节与 `origin/master` 对照。伴随记录文件可用于还原任一语言版本上次确认的文本。master 上的陈旧陈述依然有误，应依据代码纠正，不能以旧文案为准。
5. **每次编辑后重新记录配对。** 每次修改配对文档后都要重新运行 `pnpm run verify-translation-pairing --write <pair>`，让伴随记录文件跟踪已确认的双语版本。

## 文档类型体系与模板

前置元数据中的 `kind` 字段只选定一个 README 模板。[元数据参考](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-doc-writing/references/metadata-links-i18n.md#the-kind-system)中的每种文档类型都对应 [`templates/`](https://github.com/deepseek-ai/deepseek-harness/tree/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-doc-writing/templates) 下的一个模板文件，每个模板也只用于一种文档类型。文档检查依据同一组可由程序判定的事实推导出预期类型。

- `package-group` → [templates/package-group.md](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-doc-writing/templates/package-group.md) 用于包组导览（`packages/README.md`、`packages/<group>/README.md`）。介绍这一组包的概况，列明直属包，并链接到各包自行维护的详细说明。
- `package-reference` → [templates/package-reference.md](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-doc-writing/templates/package-reference.md) 用于 Cordis 插件包或服务包。提供最小挂载配置并链接到自动生成的配置目录，折叠实现细节，按门禁规定的格式写「模型体验」和「已知限制」。
- `package-library` → [templates/package-library.md](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-doc-writing/templates/package-library.md) 用于不提供插件接口的包。写明消费方的使用入口，不提供通过 profile 安装的途径或挂载配置。
- `package-bundle` → [templates/package-bundle.md](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-doc-writing/templates/package-bundle.md) 用于声明了 `dsh.bundle.patch` 的包。说明经验证的 `dsh plugin` 安装途径、分层语义和补丁文档。
- `persistence-change` → [templates/persistence-change.md](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-doc-writing/templates/persistence-change.md) 用于 `docs/persistence-changes/` 下带日期的记录。确认检测到的类型变更，列出每个根类型各自的前身及自动生成的变更后 schema。
- `persistence-release` → [templates/persistence-release.md](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-doc-writing/templates/persistence-release.md) 用于 `docs/persistence-changes/releases/` 下固定的版本标签。比较重建的历史类型，不宣称已确认兼容性。
- `persistence-format` → [templates/persistence-format.md](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-doc-writing/templates/persistence-format.md) 用于 `docs/persistence-changes/historical-formats/` 下附带完整 schema 的历史会话格式检查点。当前写入器沿用现有目录。
- `upgrade-guide` → [templates/upgrade-guide.md](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-doc-writing/templates/upgrade-guide.md) 用于 `docs/upgrade-guide/v<version>/<item>/guide.md` 及其同目录下的中文版。说明一项外部可感知的破坏性变更所需的迁移步骤，由 [dsh-create-upgrade-guide](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-create-upgrade-guide/SKILL.md) 负责维护。

写作前打开模板，遵循其框架和规则。模板说明文档类型、页面结构及各节须完成的事实核查。只有同时提供独立的模板文件、记载在案的仓库存放位置或明确声明的维护主体，以及将文档映射到该类型的专项检查，才能新增文档类型。

## 行文规则

以下规则界定各节可以写什么。所有面向人类读者的手写页面都须遵守，包 README 尤须严格执行。

- **摘要写明对象能做什么。** 开篇的 `Summary` 和面向用户的章节描述用户或 agent 能用它做什么，包括结果、收益、适用时机和主要代价。不得介绍对象的角色、类型或内部身份。包摘要中所谓「它是什么」，仅指读者能感知的能力，不涉及 Cordis 角色、注册项或内部组件。除非读者在配置、命令或公开 API 中直接使用源码标识符，否则省略。「该 seam 注册 `ctx.x` 并追加 `x/event` 记录」是在介绍内部身份。「你可以给每条消息保存一则备注，重启后备注仍会保留」才说明了它能做什么。
- **开发者章节讲解原理，切勿逐项罗列。** 折叠起来的实现说明应介绍总体设计思路、架构和大致的数据流，让读者看懂包如何运作，具体细节则链接到代码。折叠块内禁止放入完整的 API 目录、穷举所有列的清单、逐项列出的事件载荷或对 JSDoc 的复述。
- **只有开发备注可以存放未整理的内容。** 不完整的想法、草稿、未定的方向、实测产物和工作假设只能放在文末的开发备注中，并明确标注这些内容不具权威性。其余各节都用经过润色的文字描述现状。
- **只写现状。** 常规文档描述当前代码库。专门的 `persistence-change`、`persistence-release` 和 `persistence-format` 记录保留历史类型证据。版本比较和格式检查点描述实际观察到的历史情况，不断言兼容性。`upgrade-guide` 描述从所在版本目录对应的发行版到下一发行版的变化。Agent Notes 和事故复盘（postmortem）各自保留其涵盖的历史范围。
- **使用受控技术英语。** 当歧义可能改变行为时，每句都要写明执行者，只写一个主要动作。每个概念固定使用一个术语，优先使用直接的动词，拆开堆叠的指令和条件，保留原文的语气强度和例外。遵循[页面风格参考](page-style.zh.md#受控技术英语)中借鉴 ASD-STE100 的写作规范，该规范未经认证。不要为缩短句子而牺牲精确性。

## 质量标准

审阅时采用以下定义。每节开头先用一小段话引导读者，再进入各小节或展开详尽说明。

- **简洁。** 常用路径只包含达成目标所需的事实。读者点一次直达链接或展开一层细节，就能看到完整信息。
- **直观。** 先介绍前置知识，再介绍依赖这些知识的概念。读者一眼就能看出下一步该做什么，标题采用读者会搜索的术语。
- **友好。** 读者能识别成功的标志，在行动前了解风险，在遇到常见失败时恢复，并自行决定是否继续深入。
- **准确。** 每项长期有效的陈述都由一处负责维护，并有与其风险相称的验证途径。
- **便于 agent 阅读。** 元数据、稳定的标题、锚点、术语、维护归属及现行或提议状态标记支持定向检索，无须加载整个文档集。
- **新手所需信息齐全。** 不了解本仓库背景的专业工程师能通过三到五个相互链接的页面，梳理出相关架构或功能的全貌。

不要对详尽的参考文档统一限制字数。要衡量从入口开始的阅读路径长度、单次查找须浏览的无关内容量、最大章节的篇幅、标题数量和页面大小。检索成本高时，按现有的领域归属拆分。

## 审计文档集

直接阅读各项约定的权威原文，不要另写摘要。查阅 [docs/AGENTS.md](docs-standard.zh.md) 了解层级、教程和参考文档的形式、分类体系、预算及冗杂内容检查清单，查阅 [.agents/notes/README.md](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/notes/README.md) 了解 Agent Notes 的生命周期，查阅 [docs/i18n/README.md](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/i18n/README.md) 了解双语配对规则，查阅[根目录的 AGENTS.md](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/AGENTS.md) 了解长期有效的指令。审计和编辑均须排除 `.agents/notes/archived/`，归档笔记是已冻结的历史记录。

对范围内每份面向人类读者的文档按规范规定的写作顺序处理（Agent Notes 除外）。先确定文档位置，写明该文档自身的主题。划定允许的细节层次，把更深入的解释移到负责该主题的下级文档并加上链接。根据预期用途判断文档属于教程还是参考，不能凭路径判断。教程按前置知识和难度排列概念。两种形式混用且各占相当篇幅时，拆成多篇。然后核查存放位置的相关约束。每次编辑配对文档都须同步更新对侧文件，并用 `--write` 重新记录配对。绝不手动编辑自动生成的目录。移动文档时须在同一次变更中修复所有指向它的链接。

检查结构后，按冗杂内容检查清单逐项排查，先用成本最低的检查手段。用 [dsh-trim-cot-leakage](trim-leakage.zh.md) 查找混入文档的推理过程记录，检索特征短语以找出重复规则，用权威来源取代手写目录和状态清单，并从已实施的 Agent Notes 中删去迁移计划和使用将来时的规格描述。运行 `pnpm run verify-doc-budgets --list` 并统计字数，量化异常项。如果删去某段文字会改变承诺的行为本身，而非仅改变解释，应先提出行为变更方案（遵循 [dsh-find-simplifications](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-find-simplifications/SKILL.md)）。保留每条影响实际行为的规则，最好用一至三行写明，并附上解释理由的链接。不要仅为给可舍弃的推理另找去处而新写说明。

## 字数预算

`pnpm run verify-doc-budgets` 对照 [scripts/doc-budgets.manifest.json](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/scripts/doc-budgets.manifest.json) 中的上限检查常设文档。门禁失败时，遵循 [docs/AGENTS.md](docs-standard.zh.md#字数预算) 的规定，依次考虑移至合适位置、精简、提高上限。上限用于控制篇幅，不应当作删减目标。字数达到或低于目标时，仍须至少预留 5% 的空间。只有内容确实需要更多篇幅时，才能提高上限，并须在 PR（Pull Request）中说明修改 manifest（元数据清单）的理由。

## 网站发布

网站由源文档生成并经过测试，绝不能再维护一份副本。[website/docs.ts](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/website/docs.ts) 是明确列出公开页面的白名单，将 `docs/` 中的权威源文件映射到路由树。[scripts/project-doc-site.ts](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/scripts/project-doc-site.ts) 将源文件改写到可随时重新生成的 `website/.generated/` 目录树，VitePress 再以这棵目录树为输入构建网站。仓库中的 Markdown 是唯一可编辑的内容来源。译文始终与原文在同一目录配对（`foo.md`、`foo.zh.md`、`foo.i18n.yaml`），绝不按语言分目录。修改已发布的页面时，只编辑权威源文件。新增页面时，在 manifest 中添加一个条目。移动或移除页面时，在同一次变更中更新源文件、manifest 条目及所有指向该页的链接。绝不编辑 `website/.generated/`、`website/.cache/` 或 `website/.dist/`。逐项审慎设置 `DocsPage` 的所有字段，遵守网站生成脚本的链接规则。字段、侧边栏集合和预览命令见 [references/website-sync.md](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-doc-writing/references/website-sync.md)。将内容同步到构建中并不会使其上线。部署是独立步骤，须有明确要求才能执行。

## 详细参考

只加载任务所需的参考文档。本文件直接链接每份参考文档，避免 skill（技能）引用层层嵌套。

- [元数据、链接与双语配对](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-doc-writing/references/metadata-links-i18n.md) 涵盖 README 前置元数据、文档类型体系及其推导方式、描述字段的含义、仓库路径、逐行对齐和伴随记录文件。
- [页面结构与层级](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-doc-writing/references/structure-hierarchy.md) 涵盖强制规定的章节顺序、章节摘要、从用户用法到开发细节的递进、文档目录树中的位置、小型规则文件、进一步探索和开发备注的维护归属。
- [页面风格](page-style.zh.md) 涵盖简短的摘要、`-----` 章节分隔线、可折叠的章节内容和强调格式的使用。
- [审阅标准](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-doc-writing/references/review.md) 涵盖新手测试、证据核查、包 README 审阅、参考示例和验证命令。
- [网站发布](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-doc-writing/references/website-sync.md) 涵盖 manifest 字段、网站生成脚本的链接规则、预览与验证，以及如何将部署作为独立步骤处理。

[`templates/`](https://github.com/deepseek-ai/deepseek-harness/tree/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-doc-writing/templates) 下的模板为每种 `kind` 提供一套可直接使用的框架。写作前先打开文档类型所指定的模板。

用 [dsh-prose-standard](prose-standard.zh.md) 检查每句话是否完整表达约定内容，并指导编辑取舍。参考示例是 `session-persistence-jsonl` 的一对 README（[英文](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/packages/session/session-persistence-jsonl/README.md)、[中文](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/packages/session/session-persistence-jsonl/README.zh.md)）。示例包含可检索的 YAML、摘要和目录，从用户用法逐步深入到开发细节（开发者章节折叠显示），随后是「进一步探索」、符合规范的「模型体验」和「已知限制」章节，以及文末的开发备注。

## 验证

验证须覆盖受影响的文档格式，不能只检查 Markdown 语法。对于严格的承诺，须提供有针对性的有效 fixture（测试前置数据），以及能证明顶层门禁确实会失败的无效 fixture。

- README 元数据。解析 YAML，将 `kind` 映射到对应的模板和文档规范。拒绝 `name`、`audience`、未经规范约束的 `tags` 和 README 自带的 `i18n` 元数据。描述缺失或写成广告文案的也不予通过。
- 双语页面。核对结构、精确行数、术语、链接对应关系和伴随记录文件。
- 教程。实际走一遍文档描述的入门路径，或明确指明由谁负责手动验证。
- 自动生成的参考文档。运行确定性检查，确认内容与最新生成结果一致，并报告检索所需内容量的测量结果。
- 包 README。运行摘要门禁。每份英文摘要按 `wc -w` 的方式计数不得超过 100 词。门禁失败时会提示查阅本 skill 和对应的文档类型模板。运行模型体验和限制检查。如果修改了有关行为的陈述，再运行针对该包的测试。在合入有关命令的陈述前，重新运行 README 要求执行的每条命令。
- skill。运行仓库的 skill 调用元数据检查。

先运行 `pnpm run test:docs`，快速全面地检查文档（配对、换行、链接、README 门禁、预算、skill 元数据和 Agent Notes 门禁），再运行完整的 `pnpm run doc-sync`。

## 开发备注

无。
