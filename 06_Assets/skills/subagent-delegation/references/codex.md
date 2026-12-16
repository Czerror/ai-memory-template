# Codex 委派

直接调用 `collaboration` 工具，放在 `functions.exec` 之外。

- **派发**　独立任务、指定模型或指定思考档位时传 `fork_turns: "none"`，在 `message` 中补齐必要背景。按[选型与简报](../SKILL.md#选型与简报)和宿主允许的覆盖范围传 `model`、`reasoning_effort`。仅当需要继承完整历史且沿用父级配置时使用 `fork_turns: "all"`，此时不传覆盖参数。
- **可用配置**　用 `list_agent_models` 核对型号和各自支持的档位，同一目录未变时复用结果。默认值不能证明实际执行配置。
- **续做**　用成员标识或任务路径指定 `target`，状态不明先查 `list_agents`。运行中用 `send_message` 补充信息，空闲时用 `followup_task` 启动下一轮。两者沿用原配置，改型号或档位时带上必要证据，用 `spawn_agent` 新派。
- **等待**　仅剩等待时用 `wait_agent`，按预计耗时设置超时。返回的是通知摘要，按发送者核对实际消息和最终结果。
- **中断**　`interrupt_agent` 停止当前轮，代理仍可续做。验收后无需额外关闭代理。

## Mnemon

用户明确授权的 Mnemon 操作可委派专用代理。只给必要事实、范围和返回要求，按 `mnemon` 技能执行，不碰仓库、不再委派。读取授权不含写入。写入后回报操作、记录 ID 和回读结果，由主线程核对。
