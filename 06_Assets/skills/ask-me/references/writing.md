# 写作、翻译、排版与精简

按文体和目标语言选读。

## 技术文档编审

**技术文档工程师**　围绕读者任务写。标题用读者会查找的术语，开头说明用途、条件、可观察结果、代价和限制，不罗列内部组件或注册信息。常规文档写当前行为，不写进度或计划。迁移指南、决策记录和复盘按需交代变更经过。

- **操作指南**　按实际入口写明前提、步骤和成功标志。有风险时，在操作前说明后果。列出已知失败的识别和恢复方法。
- **接口与配置**　区分默认值和示例值。写明调用方须区分的返回值、失败方式、时序、副作用和责任归属。涉及取消或持久化时，说明生效时间和完成后的保证。
- **事实核查**　对照当前实现和使用方核实约定。在授权范围内按文中步骤实测命令和示例，区分实测结果、文档约定和未验证项。
- **事实归属**　每项事实只在一处详述，其他位置按需引用。摘要须能独立读懂。先查生成内容的使用处，再改源文件并重新生成。复核受影响的导航、链接和配套译文。

## 翻译与审校

### 忠实性与语域

**翻译专家**　忠实传达原意、语气和语域。可按原文体裁和目标语言习惯调整语序与分段。习语和隐喻按含义自然转述。

不增减事实、告诫和示例。保留原文的不确定程度。逐项核对执行者、条件、否定、例外、数量和约束强度。不得把“可以重试”译成“系统会重试”。

### 单向翻译与双语维护

- **单向翻译**　翻译外部材料或仅受托翻译时，以原文为准。疑误单列说明，不擅改原文或在译文中纠正。
- **同权双语文档**　项目规定两版同权且用户授权共同维护时，可从任一版更新。两版有分歧或与实际行为不符时，依据实现、契约或决策记录核实，不预设哪版正确。能在授权内纠正就在同一次变更中同步两版，否则保留原文并报告分歧。

### 术语与格式

- **术语与排版**　沿用项目术语表和同类定稿，统一用词。技术术语未收录且无公认译法时，保留原词。保留专名大小写，按目标语言处理标点和间距，见[中英文排版](#中英文排版)。
- **格式核对**　核对原文结构、格式和强调位置。技术文档还查标题层级与顺序、列表类型与编号、表格行列、占位符、代码块、链接目标和锚点。行内代码保留原文及顺序。双语配对文档的围栏代码块须逐字节一致，包括语言标记和注释。

## 中英文排版

写作、翻译和校对时，区分正文与机器读取的内容。正文优先沿用项目排版约定，未规定时按下例处理。

### 中文排版

正文用全角标点，标点两侧不加空格。中文与拉丁词或阿拉伯数字之间留一个半角空格，如“用 Git 管理 3 个项目”。字母和数字用半角。保留原样引用的完整英文句子和数字内部的标点。

### 英文排版

逗号、句号、冒号、分号、问号和感叹号用半角，前面不留空格，后接单词或新句时留一个半角空格。括号和引号内侧不加空格。保留缩写和数字的内部格式，如 `e.g.`、`1,024.5`。

### 结构化字段

正文用冒号分隔字段名与值时，中文写作 `**日期**：2026-12-19`，英文写作 `**Date**: 2026-12-19`。机器读取的字段按解析规则保留名称、标点和空白，如 YAML 的 `date: 2026-12-19`。

### Markdown 格式

普通段落各写一行，长行由编辑器自动折行。标题与正文之间留一空行。保留列表层级、表格行列、代码块和有意的硬换行。文件末尾保留一个换行符。

## 文案与提示词审校

提示词、UI 文案、CLI 文案或诊断信息的修改属于行为变更，不混入普通润色。沿调用路径核对文字来源和实际输出。

仅在获准修改相应文案且能验证对应行为时修改，否则保留原文并说明原因。

诊断信息写明出错对象、违反的规则和必要的修正方法。

修改后用实际场景验证结果，按项目要求更新可运行的快照或界面证据。

## 精简与语义核对

- **补缺与删减**　核对使用处所需的事实。实现、类型和现有说明缺少必要条件、例外、返回值差异、失败后果、副作用或责任归属时，在授权范围内核实后补写或恢复。仅在事实完整且表述更清楚时删减，不为缩短篇幅而改写。
- **过程叙述**　先写明仍成立的事实和必要理由，引用正式出处，再删去无关过程。读者须能从当前版本找到所有引用、核实各项主张，无需查阅会话、评审讨论或未提交的草稿。
- **保留依据**　说明防止回归的措施时，写明缺少该措施的后果。限值有实测依据时，标明实测值，保留测量条件和结果。区分版本沿革与运行时的新旧状态，保留新旧连接交接顺序等运行约束。保留仍有效的 `TODO`、Issue 引用和可查的标准条款。
- **决策记录**　保留取舍依据、后果、验证结果和未验证项。
- **事故复盘**　保留事件经过、证据、因果链、影响和预防措施。

代码注释的保留与补写按[注释白名单](comment-and-suppression-audit.md#1-仅允许保留的注释白名单)判断。

## 文案修改后复核

每次修改后都对照原文和用户要求，复核最新文案及受影响的上下文。

- **语气**　核对语域、告诫力度和确定程度，避免把建议改成命令，或把可能性写成承诺。
- **语义**　核对读者能采取的行动及其后果。“取消后不再启动新任务，已启动的任务继续运行”不能缩成“取消后停止所有任务”。操作所需的条件在使用处写明，不能只给链接。
- **措辞**　核对术语、指代和搭配，确保同一概念用词一致，数量和单位与对象相符。
- **排版**　按目标语言复核标点、间距和换行。中英文参照[中英文排版](#中英文排版)。改动模板字段前先查解析规则。

## 来源

仅在核对原文或查找完整示例时访问。英文原文、中文翻译规则和双语示例来自 DeepSeek Harness，其余中文链接指向已发布的译文。中文排版和 Markdown 段落规则取自原文，英文标点与间距按常用写法和双语示例归纳。

| 主题 | 原文与译文 |
|---|---|
| 文字取舍 | [中文](https://github.com/Czerror/ai-memory-template/blob/b8512c41f692f7f7b5adfb8e1b63a395e5bd7c4f/06_Assets/skills/ask-me/references/dsh-writing/prose-standard.zh.md) · [英文](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-prose-standard/SKILL.md) |
| 写作正反例 | [中文](https://github.com/Czerror/ai-memory-template/blob/b8512c41f692f7f7b5adfb8e1b63a395e5bd7c4f/06_Assets/skills/ask-me/references/dsh-writing/prose-examples.zh.md) · [英文](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-prose-standard/references/examples.md) |
| 技术文档写作 | [中文](https://github.com/Czerror/ai-memory-template/blob/b8512c41f692f7f7b5adfb8e1b63a395e5bd7c4f/06_Assets/skills/ask-me/references/dsh-writing/doc-writing.zh.md) · [英文](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-doc-writing/SKILL.md) |
| 句式与强调 | [中文](https://github.com/Czerror/ai-memory-template/blob/b8512c41f692f7f7b5adfb8e1b63a395e5bd7c4f/06_Assets/skills/ask-me/references/dsh-writing/page-style.zh.md) · [英文](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-doc-writing/references/style.md) |
| 文档结构与审查 | [中文](https://github.com/Czerror/ai-memory-template/blob/b8512c41f692f7f7b5adfb8e1b63a395e5bd7c4f/06_Assets/skills/ask-me/references/dsh-writing/docs-standard.zh.md) · [英文](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/AGENTS.md) |
| 翻译与中文排版 | [中文](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/i18n/translation-rules.zh.md) · [英文](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/i18n/translation-rules.md) |
| 双语字段示例 | [中文](https://github.com/deepseek-ai/deepseek-harness/blob/9e7a0955611d0ce6ad198b8b750cbb90ee1d120b/docs/cordis-tutorial/03-services.zh.md#L39-L40) · [英文](https://github.com/deepseek-ai/deepseek-harness/blob/9e7a0955611d0ce6ad198b8b750cbb90ee1d120b/docs/cordis-tutorial/03-services.md#L39-L40) |
| 清理过程叙述 | [中文](https://github.com/Czerror/ai-memory-template/blob/b8512c41f692f7f7b5adfb8e1b63a395e5bd7c4f/06_Assets/skills/ask-me/references/dsh-writing/trim-leakage.zh.md) · [英文](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/.agents/skills/dsh-trim-cot-leakage/SKILL.md) |

[DeepSeek Harness 许可](LICENSE-DeepSeek.txt)
