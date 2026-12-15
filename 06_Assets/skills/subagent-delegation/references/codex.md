# Codex 委派

直接调用 `collaboration` 工具，不放进 `functions.exec`。

- **派发**　`spawn_agent` 默认继承会话历史。独立任务显式传 `fork_turns: "none"`，在 `message` 中提供可独立执行的简报。默认继承主线程模型。仅用户、适用指令或技能明确要求时，使用独立上下文并按需传入 `model`、`reasoning_effort`。
- **配置核对**　`list_agent_models` 只列可选项和默认值。未指定且无回显时，思考档位标「未确认」，不据此推断。
- **续做**　以原代理标识或任务路径为 `target`，状态不明时查 `list_agents`。运行中补充信息用 `send_message`。需要已完成本轮的成员继续工作时用 `followup_task`。普通消息不会唤醒空闲成员。
- **等待**　仅剩等待时用 `wait_agent`，按预计耗时设置超时。返回的是通知摘要，按发送者核对实际消息和最终结果。
- **中断**　`interrupt_agent` 停止当前轮，代理仍可续做。验收后无需额外关闭代理。

## Mnemon

用户明确授权的 Mnemon 操作可委派专用代理。只给必要事实、范围和返回要求，按 `mnemon` 技能执行，不碰仓库、不再委派。读取授权不含写入。写入后回报操作、记录 ID 和回读结果，由主线程核对。
