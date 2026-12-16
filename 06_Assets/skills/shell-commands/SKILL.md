---
name: shell-commands
description: 在本机执行 Shell 命令前，或编写 PowerShell 交互脚本时使用。
metadata:
  short-description: "本机 Shell 命令与 PowerShell 交互脚本"
---

# 本机 Shell 规范

优先用 Git Bash 或 DSH UCRT64。Windows 原生命令、.NET API、交互脚本和普通文件删除用 [PowerShell](references/pwsh.md)。仓库目录、联网代理和操作权限遵循全局指令。

## 输入与输出
- 测试和构建先看终端输出，证据不足再读日志，大文件用 `rg` 定位。需保留完整非敏感输出或统计耗时排名时，重定向到任务目录再解析。测试进程不接筛选管道。
- 原生程序返回后立即保存退出码，Bash 用 `$?`，PowerShell 用 `$LASTEXITCODE`。独立调用解析输出后传回原退出码。
- 按行读取的非交互程序可用 `printf '%s\n' ... | "$exe"`，写端关闭后可读到 EOF。编写菜单或启动器看[交互脚本](references/interactive-script.md)，验证 PowerShell 短菜单用[子进程验证](references/test-harness.md)。

## 长命令与超时

按预计耗时设置等待时间。每项后台任务由一人跟踪，先做独立工作，避免短轮询。

- **Codex**　看到 `Script running with cell ID` 时，用 `functions.wait` 传 `cell_id` 取工具结果。`exec_command` 返回 `session_id` 时，用 `write_stdin` 传空 `chars` 和足够的 `yield_time_ms`，直至命令退出。
- **DSH**　`bash` 或 `pwsh` 返回 `background` 或 `promoted` 时记录 `jobId`。通知已含所需输出和退出码时直接验收，否则用 `job_output({ job_id: jobId })` 补取增量或状态。仅剩等待时加 `wait: true`。等待上限用 `timeout_ms`，命令超时用 `timeoutMs`。`running`、`stopping` 尚未结束，`completed` 仍须查退出码。

超时先查状态、产物和端口。进程中断或缺少退出码时说明未验证项。测试摘要只覆盖已完成的阶段。后台任务结束后复查仍需运行的子进程。

## 测试隔离

- 将 `TEMP`、`TMP` 指向已创建的任务目录 `$Task`。Git Bash 或 DSH UCRT64 启动 Windows 程序时，先用 `TaskWin=$(cd -- "${Task:?}" && pwd -W)` 取得 Windows 绝对路径，成功后执行 `export TEMP="$TaskWin" TMP="$TaskWin"`。测试 DSH 时隔离 `DSH_HOME`，如 `export DSH_HOME="$TaskWin/dsh-home"`。
- 从项目脚本核对参数转发、并发和超时。争用同一产物或锁时串行。
- 核对命中用例名、总数、通过、失败、跳过、耗时和退出码。Node 的 `--test-name-pattern` 未命中时可能只显示文件名并计为通过。`--test-timeout` 约束测试，进程退出另行确认。

## 服务与进程

- 后台服务隐藏启动，使用独立配置和回环随机端口。先确认支持端口 `0`，限时核对实际监听、就绪响应、启动错误和提前退出。
- 记录进程句柄或 PID、创建时间和父子关系。[查询监听 PID](references/pwsh.md#只读核对端口) 后与记录比对。进程名、命令行关键词或新增 PID 只能提供线索，可能匹配包装器或诊断命令。
- 优先正常退出。结束整棵树前核实所有后代归属，归属不明则保留并报告。复查原进程、后代和端口。

## 删除

普通文件与目录先[核实路径和链接](references/pwsh.md#删除前核对)，按全局删除硬护栏逐个执行、复查。边界不明或执行被拒时保留现场并报告。

### Windows 临时工作树

首次移除就启用 `-c core.longpaths=true`。遇到 `Filename too long`，先对照 `git -C "$Repo" worktree list --porcelain` 和原目录。

- **仍有登记**　仅上次未启用长路径且工作树完整、干净、符合清理条件时，启用长路径重试一次。
- **已无登记**　若目录仍在且无 `.git`，核实路径、残留和链接指向。只清理本次任务独占的残留，不跟随链接删除目标。

无法确认安全或重试失败时保留现场，禁用 `--force` 和批量 `prune`。

## Git Bash 与 Node

- 路径变量加双引号，按接收方格式传递路径。`cygpath` 可用时，`-u` 转 Bash 路径，`-w` 转 Windows 路径。`/X` 被误转成路径时，用 `//X` 或仅为当前命令设置 `MSYS_NO_PATHCONV=1`。
- `[[ ... ]]` 失败先核对解释器，`bad interpreter` 检查脚本首行和换行符。
- 一次性 ESM 探针用 `node --input-type=module -e '…'`。用目标仓库的 `package.json` 创建 `createRequire` 来解析项目依赖。动态导入 Windows 绝对路径先用 `pathToFileURL`。`node --check` 只验证语法。
