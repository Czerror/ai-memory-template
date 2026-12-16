# 06_Assets · 附件

保存供知识页和项目资料引用的脚本、图片、APK、日志及验证快照。按用途从下表进入，具体内容再由对应 README 或文件路径定位。

| 用途 | 入口 | 内容 |
|---|---|---|
| <用途说明> | `<文件或目录/README.md>` | <来源与简要说明> |

新增资产使用 `<用途>-<YYYYMMDD>-<短描述>` 命名。多文件项目快照在目录内放 README；一次性单脚本由本表直接链接。

## 模板仓库配套资源

| 资源 | 用途 |
|---|---|
| [dev-workflow](skills/dev-workflow/SKILL.md) | 按项目约定执行本地或远程交付及专项检查 |
| [subagent-delegation](skills/subagent-delegation/SKILL.md) | 选择模型与档位，约定子代理分工、写区与验收 |
| [sync-from-vault.mjs](tools/sync-from-vault.mjs) | 将本地知识库中的通用模板、维护脚本和视图同步到模板仓库，默认只预览 |

技能按需复制整个目录，保留参考文件、脚本与许可。开发技能的部分参考资料改编自 pstack，见 [pstack 许可](skills/dev-workflow/references/LICENSE)。技能目录审计脚本的来源见[脚本许可](skills/dev-workflow/scripts/LICENSE)。同步工具默认以本文件所在目录的上一级为目标，可用 `--target` 指定其他目录。
