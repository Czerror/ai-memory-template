# 注释与抑制指令审查

审查代码注释、变通说明及类型和 Lint 抑制指令。单独审计只读并给出清理建议，获准清理后再改动。

按指定的文件或差异审查，未指定时检查当前分支相对集成分支的完整差异，含工作区改动。

## 1. 仅允许保留的注释白名单

下列注释有依据时保留。在授权范围内补写缺失的必要说明。清理复述实现的注释、分节横幅、注释掉的废弃代码和变通说明中的冗余内容。

1. **许可证或法律声明头**。
2. **外部约束**　说明外部依赖、平台、供应商或协议强制要求的非显然行为。先在当前可达路径上核实。
3. **格式与抑制指令**　可保留 `// prettier-ignore`。仅当核实 Lint 规则有缺陷、过苛或只涉及样式，且不会掩盖真实缺陷或削弱正确性、安全性检查时，才可抑制。保留合规抑制指令（含覆盖率忽略）及其必要理由。契约允许的空 `catch` 也保留必要理由。理由有误则据实更正。
4. **公共 API 契约文档注释**。
5. **待办与依据**　保留仍有效的 `TODO` 和 Issue 引用，以及解释约束的 RFC 或其他标准条款。
6. **实现和类型无法表达的必要说明**　写明跨调用点的时序、并发约束、资源所有权或安全边界及违反后果。实测标定的常量保留测量条件、结果和取值依据。测试设计不明显时，说明特定夹具、入口或断言的必要性，不逐步解说测试。

本项目的代码可通过重命名、拆分、收紧类型或重构表达意图时，标出具体符号。可自动检查的约束按[第 3 节第 4 项](#3-执行步骤)处理。

## 2. 高危模式重点核查

- **类型与 Lint 抑制**　遇到 `eslint-disable`、`@ts-ignore`、`@ts-expect-error` 等，查明被抑制的规则。凡能拦截真实缺陷、保护正确性或保障安全的规则，不得抑制。标出对应符号，从根源修复。
- **警示与变通说明**　遇到 `IMPORTANT`、`do not remove`、`do not change wording`、`too risky`、`fine for now` 等提示或长篇解释时，先查相邻代码。依据不明时追踪具体符号、调用点和相关提交或 PR。不得仅通过缩短措辞保留不符合条件的注释。

## 3. 执行步骤

1. **定位**　局部改动由主线程核对，范围大或风险高时可委派独立审查员只读定位。列出范围内待删注释、需重构的符号和声称必须保留的约束。
2. **核实**　排除越界修改和白名单误删，检查是否遗漏类型或 Lint 抑制指令。核实后仍无依据的注释列为待删项，其中的长篇变通说明还要标出需重构的具体符号。可自动检查的内部约束按第 4 项处理。
3. **修复**
   - 简单问题直接删除死路径、多余参数或改用正确 API。
   - 需要重构本项目代码时，按[「根因与异常」和「先减后增」](planning-and-implementation.md#编码规范)在当前范围内以最小改动修复根因。不要用兜底逻辑掩盖症状。
4. **落实约束**　本项目可自动检查的已核实约束，在授权范围内用成本最低的类型、运行时校验、测试或既有 Lint 规则落实。确认能拦截实际违规后，仅删检查已充分表达的冗余说明，未表达的必要理由按白名单保留。范围内无法落实时暂留必要说明并报告缺口。

## 4. 交付回报

报告涉及的文件数、删除的注释数、经核实的保留项、根因修复和新增检查。说明尚未落实的约束和超出范围的问题。

本地适配版，依据 [pstack `no-comments`](https://github.com/cursor/plugins/blob/aa9d1dfec8a1e0a24e6cd71fb4f85d8ce66e75cb/pstack/skills/no-comments/SKILL.md) 与 [`comment-sicko.md`](https://github.com/cursor/plugins/blob/aa9d1dfec8a1e0a24e6cd71fb4f85d8ce66e75cb/pstack/agents/comment-sicko.md) 编写。注释保留条件另参考 DeepSeek Harness 的[文字取舍](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-prose-standard/SKILL.md)与[过程叙述清理](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-trim-cot-leakage/SKILL.md)。[pstack MIT 许可](LICENSE-pstack.txt) · [DeepSeek Harness 许可](LICENSE-DeepSeek.txt)
