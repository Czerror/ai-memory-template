# DSH Team 任务板

成员共享文件系统。主线程用 `team_task_create` 写明目标和验收条件，`blocked_by` 记录前置任务，`write_scopes` 用工作区相对路径，只提示范围，不加锁。

- **查任务**　用 `team_task_list` 查就绪任务，`owner` 与 `unowned` 互斥，按 `nextCursor` 翻页。执行前用 `team_task_get` 核实负责人、依赖和版本。
- **更新**　`team_task_update` 传 `task_id`、最新 `expected_revision` 和 `action`。冲突或持久化结果不明时，重读后再决定是否重试。
- **认领与指派**　根代理用 `reassign` 指派给自己或可续聊的后代，`owner` 填实际成员名。成员对主线程指定且无主、就绪的 `pending` 任务用 `claim`。本人已负责的 `in_progress` 任务直接执行。
- **续派与通知**　就绪、更新或转派不会发消息、启动成员或唤醒 `wait_agent`。按[成员复用](../SKILL.md#成员复用)选人，需行动时用 `send_message` 发送任务 ID 和本轮变化，成员重读任务后执行。
- **完成**　成员回报结论和验证证据，根代理复核所有必需结果。需要在任务板留存时，将结论和证据位置追加到原说明，用 `edit` 提交完整的 `description`。验收后用最新版本号执行 `complete` 标记完成。普通进度留在任务板。解除阻塞或更正结论时通知受影响成员。

中断代理或关闭 Team 不会自动释放任务，关闭任务板也不会停止成员。按委派规则确认停写后再 `release` 或 `reassign` 并通知接手人。
