# 06_Assets · 附件

按项目或主题归档，单个文件也放入所属目录。项目名和用途名不带日期。不同构筑、等级、语言或用途按内容命名。只有同一资料存在多份修订时，才在内部副本名标明版本号或日期。

本页登记项目入口。多组资料由项目 `README.md` 导航，成套附件保留内部结构。新增材料按[收集箱流程](../00_Inbox/README.md)整理。

| 项目或主题 | 入口 | 内容 |
|---|---|---|
| <项目名> | `<项目名>/README.md` | <用途说明> |

## 模板仓库配套资源

| 资源 | 用途 |
|---|---|
| [ask-me](skills/ask-me/SKILL.md) | 代码开发与交付、技术文档编审、各类文本的翻译与审校、代理指令和技能的优化与评测 |
| [subagent-delegation](skills/subagent-delegation/SKILL.md) | 子代理分工与推理档位、成员复用、写区交接和结果验收 |
| [shell-commands](skills/shell-commands/SKILL.md) | 本机 Shell 命令与 PowerShell 交互脚本 |
| [sync-from-vault.mjs](tools/sync-from-vault.mjs) | 将本地知识库中的通用模板、维护脚本和视图同步到模板仓库，默认只预览 |

技能按需复制整个目录，保留参考文件、脚本与许可。`ask-me` 的部分参考资料改编自 pstack，见 [pstack 许可](skills/ask-me/references/LICENSE-pstack.txt)。技能目录审计脚本的来源见[脚本许可](skills/ask-me/scripts/LICENSE)。[写作、翻译、排版与精简](skills/ask-me/references/writing.md)参考 DeepSeek Harness 的文档规范，见 [DSH 许可](skills/ask-me/references/LICENSE-DeepSeek.txt)。同步工具默认以本文件所在目录的上一级为目标，可用 `--target` 指定其他目录。
