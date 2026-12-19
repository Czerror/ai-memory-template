# Codex 委派

直接调用 `collaboration` 工具，放在 `functions.exec` 之外。

- **派发**　独立任务、指定模型或档位时传 `fork_turns: "none"`，用 `message` 补齐背景。按[推理档位与简报](../SKILL.md#推理档位与简报)和宿主限制传 `reasoning_effort`。沿用当前模型时省略 `model`。仅在用户指定其他模型且宿主允许时传 `model`。
- **继承**　仅在需要完整历史且沿用父级配置时传 `fork_turns: "all"`，不传覆盖参数。
- **可用配置**　用 `list_agent_models` 核对型号和各自支持的档位，同一目录未变时复用结果。默认值不能证明实际执行配置。
- **续做**　`target` 填成员标识或任务路径。状态不明先查 `list_agents`。运行中用 `send_message`，空闲时用 `followup_task`，均沿用原配置。换模型或档位时，附必要证据用 `spawn_agent` 新派。
- **等待**　仅剩等待时用 `wait_agent`，按预计耗时设置超时。返回的是通知摘要，按发送者核对实际消息和最终结果。
- **中断**　`interrupt_agent` 停止当前轮，代理仍可续做。验收后无需额外关闭代理。
