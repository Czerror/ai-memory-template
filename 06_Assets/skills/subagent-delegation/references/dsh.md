# DSH 委派

## 派发

- 以工具说明确认上下文能力。`subagent` 默认独立，DSH 的一次性 Codex 后端也不继承对话。`subagent_fork` 只继承已完成轮次。用用户的语言写 `description`，在 `prompt` 补齐未继承的信息和本轮要求。
- 按当前工具能力用 `list_subagent_models` 查可选路由，按主文选型。指定模型时成对传 `provider` 和 `model`，支持时同时传该路由接受的 `reasoning_effort`。只支持 `agent_preset` 时选匹配预设。宿主自行路由时按回显报告，成员名不代表实际配置。
- 预计多轮协作时优先选可续聊的本地成员。需要共享任务归属或依赖且提供了 `team_task_*` 时用 [Team 任务板](dsh-team.md)。

## 续做与结果

用返回的 `name` 指定成员。本地成员用 `send_message({ agent, message })` 续聊，即使写「无需回复」也可能唤醒空闲成员。一次性外部执行不能续聊，中断后不能恢复。

优先用完成通知向在线的直接父代理交付，不重复发送相同摘要。跨层续聊或转派时约定向派发者显式回报。本地成员若以向直接父代理发消息结束工作，须在消息中写全结果，完成通知可能省略正文。

仅剩等待时让出当前轮，收到结果再验收。`wait_agent` 返回 `timedOut: false` 只表示有输入待交付，结束本次工具执行后查看消息。

## 中断与写区

`interrupt_agent` 异步请求停止指定代理，后代继续运行。逐个核实停写。Shell 作业工具不能管理子代理。

`list_agents` 仅列出能访问的可续聊成员，不含一次性外部执行。`inactive` 仅表示当前无运行轮次。`corrupt`、`unsupported` 或 `unavailable` 表示无法枚举该成员的后代。列表缺项不足以证明写区已释放。
