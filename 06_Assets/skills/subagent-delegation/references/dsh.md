# DSH 委派

## 派发

- 按当前工具说明确认上下文。`subagent` 默认独立，一次性 Codex 后端也不继承对话。`subagent_fork` 只继承已完成轮次。用用户的语言写 `description`，在 `prompt` 补齐未继承的信息和本轮要求。
- 按[选型与简报](../SKILL.md#选型与简报)决定配置。提供 `list_subagent_models` 时用它核对可用路由。指定模型时成对传 `provider` 和 `model`，支持时同时传该路由接受的 `reasoning_effort`。只支持 `agent_preset` 时选匹配预设。宿主自行路由时以回显为准。
- 多轮协作优先选可续聊的本地成员。需要共享任务归属或依赖且提供了 `team_task_*` 时用 [Team 任务板](dsh-team.md)。

## 续做与结果

用返回的 `name` 指定成员。`send_message({ agent, message })` 可续聊本地成员，消息即使写了「无需回复」也可能唤醒空闲成员。一次性外部执行不能续聊，中断后不能恢复。

普通委派中，宿主要求发信时用 `send_message` 向派发者一次发全结论、证据和未决项。Team 按[任务板](dsh-team.md)交接。

自动完成通知只发给在线的直接父代理。最后一步已向父代理发信时，通知可能省略正文。跨层续派或转派时，向当前派发者显式回报。已收到完整结果的成员无需重复通知。

仅剩等待时让出当前轮，收到结果再验收。`wait_agent` 返回 `timedOut: false` 表示有输入待交付，结束本次工具执行后查看消息。

## 中断与写区

`interrupt_agent` 异步请求停止自己的直接或更深层后代。同级成员需由共同上级中断。目标的后代仍会运行，按[写入边界](../SKILL.md#写入边界)逐一确认停写。Shell 作业工具不能管理子代理。

`list_agents` 仅列出可访问的可续聊成员，不含一次性外部执行。`inactive` 只表示当前无运行轮次。`corrupt`、`unsupported` 或 `unavailable` 表示无法枚举该成员的后代。列表缺项不足以证明写区已释放。
