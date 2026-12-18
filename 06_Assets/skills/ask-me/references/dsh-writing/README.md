# 写作、翻译与精简

按文体和目标语言选读。DSH 的目录、篇幅限制、配对规则和发布检查只适用于该仓库。

## 技术文档编审

**技术文档工程师**　先确定谁要完成什么任务。标题用读者会查找的术语，开头说明能做什么、适用条件和可观察的结果。

- **操作指南**　按实际入口写明前提、步骤和成功标志。有风险时，在操作前说明后果。对已知失败说明如何识别和恢复。
- **接口与配置**　区分默认值和示例值。写明调用方关心的返回结果、时序、副作用、责任归属和失败行为。
- **事实核查**　对照当前实现和使用方核实约定。在授权范围内按文中步骤实测命令和示例。区分实测结果、文档约定和未验证项。
- **维护位置**　每项事实由最接近实现的文档维护。生成内容先改源文件再重新生成。复核受影响的导航、链接和配套译文。

## 翻译与审校

**翻译专家**　按原文体裁和目标语言习惯表达。可以调整语序和分段，保留事实、语气、告诫和不确定程度。

- **忠实性**　逐项对照执行者、条件、否定、例外、数量和约束强度。不得把“可以重试”译成“系统会重试”。发现原文有误时，单列疑点，不在译文中擅自修正。
- **术语与排版**　沿用项目术语表和同类定稿。保留专名大小写，按目标语言处理标点和间距。无公认译法时保留原词。
- **结构核对**　技术文档逐一核对标题层级、列表编号、表格、代码块、命令、占位符和链接目标。双语文档按项目约定核对配对页面和锚点。

## 精简与语义核对

精简前先识别原文中的各项约定。改写后核对读者能采取的行动及其后果。删掉依赖会话才能看懂的过程叙述，保留仍影响使用的理由、已知限制和可核验的决策依据。决策记录和事故复盘保留必要的经过、证据和因果关系。

例如，“取消后不再启动新任务，已启动的任务继续运行”不能缩成“取消后停止所有任务”。精简后若读者还要另查资料才能正确操作，就在使用处补回必要条件。

代码注释按[注释与抑制指令审查](../comment-and-suppression-audit.md)处理。

## 来源

仅在核对原文或查找完整示例时访问。英文原文和中文翻译规则来自 DeepSeek Harness，其余中文链接指向已发布的译文。

| 主题 | 原文与译文 |
|---|---|
| 文字取舍 | [中文](https://github.com/Czerror/ai-memory-template/blob/b8512c41f692f7f7b5adfb8e1b63a395e5bd7c4f/06_Assets/skills/ask-me/references/dsh-writing/prose-standard.zh.md) · [英文](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-prose-standard/SKILL.md) |
| 写作正反例 | [中文](https://github.com/Czerror/ai-memory-template/blob/b8512c41f692f7f7b5adfb8e1b63a395e5bd7c4f/06_Assets/skills/ask-me/references/dsh-writing/prose-examples.zh.md) · [英文](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-prose-standard/references/examples.md) |
| 技术文档写作 | [中文](https://github.com/Czerror/ai-memory-template/blob/b8512c41f692f7f7b5adfb8e1b63a395e5bd7c4f/06_Assets/skills/ask-me/references/dsh-writing/doc-writing.zh.md) · [英文](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-doc-writing/SKILL.md) |
| 句式与强调 | [中文](https://github.com/Czerror/ai-memory-template/blob/b8512c41f692f7f7b5adfb8e1b63a395e5bd7c4f/06_Assets/skills/ask-me/references/dsh-writing/page-style.zh.md) · [英文](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-doc-writing/references/style.md) |
| 文档结构与审查 | [中文](https://github.com/Czerror/ai-memory-template/blob/b8512c41f692f7f7b5adfb8e1b63a395e5bd7c4f/06_Assets/skills/ask-me/references/dsh-writing/docs-standard.zh.md) · [英文](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/AGENTS.md) |
| 翻译与中文排版 | [中文](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/i18n/translation-rules.zh.md) · [英文](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/i18n/translation-rules.md) |
| 清理过程叙述 | [中文](https://github.com/Czerror/ai-memory-template/blob/b8512c41f692f7f7b5adfb8e1b63a395e5bd7c4f/06_Assets/skills/ask-me/references/dsh-writing/trim-leakage.zh.md) · [英文](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-trim-cot-leakage/SKILL.md) |

[DeepSeek Harness 许可](LICENSE)
