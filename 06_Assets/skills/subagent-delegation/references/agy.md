# AGY 委派

适用于 Antigravity 本地会话。按当前会话提供的工具和参数操作，沿用[通用分工](../SKILL.md#分工与简报)和[写入边界](../SKILL.md#写入边界)。

## 首次派发

- 用 `invoke_subagent` 指定子代理类型 `TypeName` 和区分同级成员的职责名 `Role`。子代理从空白对话开始。在 `Prompt` 中给出完整简报，记录返回的会话 ID（`conversationId`）、职责和工作区。
- 按 `invoke_subagent` 的实际选项配置。沿用当前模型时默认用 `inherit`，按需选用工具说明中的 `flash_lite`、`flash` 或 `pro`；`Model` 中未附说明的具体模型或档位选项仅在用户明确指定时传入。仅当工具提供独立推理档位参数时，按[推理档位与简报](../SKILL.md#推理档位与简报)显式指定，否则由宿主控制。
- 工作区与对话历史分开。选择 `inherit` 或 `share` 时核对实际路径与写区。需要隔离时，先确认 `branch` 创建的工作树符合仓库与用户约定。

## 成员通信与续做

- 用 `send_message` 按会话 ID 联系父代理、子代理或已知 ID 的同级成员。按[成员直联](../SKILL.md#成员直联)交接。
- 运行中的成员可接收补充信息。空闲成员收到消息会带着原上下文继续，即使消息写了「无需回复」。换票先核对该成员能否访问新的工作树。
- 用 `manage_subagents` 查看或终止直属成员，在 CLI 中也可用 `/agents` 查看状态。终止前先整合改动或留存产物。终止成员会一并结束其后代，并删除其 `share` 或 `branch` 工作区。已终止的成员无法唤醒，按[换人规则](../SKILL.md#成员复用)交接。
- 子代理状态不含后台 Shell 作业，移交前用 `manage_task` 另查。

[官方子代理说明](https://antigravity.google/docs/subagents/?app=cli)
