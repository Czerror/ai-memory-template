---
name: shell-commands
description: 在本机执行 Shell 命令前，或编写 PowerShell 交互脚本时使用。
metadata:
  short-description: "本机 Shell 命令与 PowerShell 交互脚本"
---

# 本机 Shell 规范

结合退出码和命令输出判断操作是否生效，必要时核对目标状态。

优先用 Git Bash 或 DSH UCRT64。Windows 原生命令、.NET API 和交互脚本用 [PowerShell](references/pwsh.md)。删除前按[目标类型](#删除)选择命令。

## 命令与路径

- **会话变量**　使用任务专属名称，避开 `$HOME`、`$TEMP`、`$PROFILE`、`$PWD`、`$PSHOME` 等。PowerShell 变量名不区分大小写，家目录通过 `$env:USERPROFILE` 只读访问。
- **仓库命令**　在任务临时根目录运行 `git -C "$Repo" <cmd>`、`pnpm --dir "$Repo" <script>`。`$Repo` 用绝对路径，脚本查仓库 `package.json`。
- **临时目录**　测试或运行会生成临时文件的仓库命令时，在同次调用中把 `TEMP`、`TMP` 指向已建的任务专属目录 `$Task`。Git Bash 或 DSH UCRT64 启动 Windows 程序前，先用 `TaskWin=$(cd -- "${Task:?}" && pwd -W)` 取 Windows 绝对路径，成功后执行 `export TEMP="$TaskWin" TMP="$TaskWin"`。

## 输入与输出

- 测试和构建先看终端，不足再查日志。大文件用 `rg` 定位。需保留完整非敏感输出或统计耗时排名时，重定向到任务目录再解析。测试进程不接筛选管道。
- 重复测量先看目标指标、耗时和退出状态。指标缺失、结果异常或执行失败时，再按需查诊断输出。
- 原生程序返回后立即保存退出码，Bash 用 `$?`，PowerShell 用 `$LASTEXITCODE`。独立调用解析输出后传回原退出码。
- 非交互程序按行读入时可用 `printf '%s\n' ... | "$exe"`，写端关闭后可读到 EOF。
- **编写 PowerShell 脚本**　菜单见[输入与退出](references/interactive-script.md#输入与退出)，启动器见[后台服务](references/interactive-script.md#后台服务)。
- **验证 PowerShell 脚本**　用预定输入测试短菜单见[重定向输入](references/test-harness.md#1-重定向输入)，真实交互或服务收尾见[交互与收尾](references/test-harness.md#2-交互与收尾)。

## 长命令与超时

按预计耗时设置等待时间，期间先做独立工作，避免短轮询。

- **Codex**　遇到 `Script running with cell ID` 就用 `functions.wait` 传 `cell_id`。若 `exec_command` 返回 `session_id`，用 `write_stdin` 传空 `chars` 和足够的 `yield_time_ms`，直到命令退出。
- **DSH**　`bash`、`pwsh` 支持后台执行时，默认显式传 `run_in_background: true`。仅前台执行受 `timeoutMs` 限制，到期按配置转后台或终止。
- **DSH 作业**　返回 `background` 或 `promoted` 就记录 `jobId`。通知含所需输出和退出码就直接验收，否则用 `job_output({ job_id: jobId })` 补取增量或状态。
  - 仅剩等待时加 `wait: true`。`timeout_ms` 只限制本次等待。
  - `running`、`stopping` 均未结束。`completed` 仍须查退出码。

超时先查状态、产物和端口。中断或缺少退出码时说明未验证项，测试摘要只含已完成阶段。后台任务结束后复查仍需运行的子进程。

## 测试隔离

- 测试 DSH 时隔离 `DSH_HOME`，如 `export DSH_HOME="$TaskWin/dsh-home"`。
- 从项目脚本核对参数转发、并发和超时。争用同一产物或锁时串行。
- 定向测试查命中的用例名，全量测试查总数、通过、失败和跳过数。两者都查失败项、耗时和退出码。
- Node 的 `--test-name-pattern` 未命中也可能只列文件名并计为通过。`--test-timeout` 只限测试，须另查进程是否退出。

## 服务与进程

- 后台服务隐藏启动，使用独立配置和回环随机端口。先确认支持端口 `0`，限时核对实际监听、就绪响应、启动错误和提前退出。
- 记录进程句柄或 PID、创建时间和父子关系。[查询监听 PID](references/pwsh.md#只读核对端口) 并比对记录。进程名、命令行关键词和新增 PID 可能匹配包装器或诊断命令，仅作线索。
- 优先正常退出。结束整棵树前核实所有后代归属，归属不明则保留并报告。复查原进程、后代和端口。

## 删除

普通文件和目录遵守全局「删除硬护栏」。使用 `pwsh` 时先[核实路径和链接](references/pwsh.md#删除前核对)。边界不明先问。操作被拒或删除失败时保留现场并报告，不换 Shell 重试。核对退出状态并确认目标已删除后，再处理下一个。

### Bash 删除

仅在 `pwsh` 不可用时使用。在同一 Bash 环境中核对、删除和复查。只接受以 `/` 开头、能原样写入一对单引号的绝对路径。

用 `pwd -P` 确认当前目录，单独用 `realpath -e -- '<目标绝对路径>'` 核实真实路径和授权范围。沿原路径从根目录逐级检查到目标。除根目录外，待查路径末尾不带 `/`。对每一级用 `find -P '<待查绝对路径>' -maxdepth 0 -type l -print` 检测链接。各项检查须成功（退出码 `0`），且每次 `find` 均无输出。发现链接或检查失败时保留并报告。核实目标类型后按下表处理。

| 已核实的目标 | 处理方式 |
| --- | --- |
| 普通文件 | `command unlink '<已核实的文件绝对路径>'` |
| 空目录 | `command rmdir -- '<已核实的空目录绝对路径>'` |
| 非空目录 | 保留并报告路径，不递归清空 |

### Windows 临时工作树

按全局「临时 worktree」核对清理条件，用 `git -C "$Repo" -c core.longpaths=true worktree remove "<绝对路径>"` 移除。遇到 `Filename too long`，先对照 `git -C "$Repo" worktree list --porcelain` 和原目录。

- **仍有登记**　仅上次未启用长路径且工作树完整、干净、符合清理条件时，启用长路径重试一次。
- **已无登记**　若目录仍在且无 `.git`，核实路径、残留和链接指向。只清理本次任务独占的残留，不跟随链接删除目标。

无法确认安全或重试失败时保留现场。禁用 `--force` 和批量 `prune`。

## Git Bash 与 Node

- 非删除命令中的路径变量加双引号，按接收方格式传递路径。`cygpath` 可用时，`-u` 转 Bash 路径，`-w` 转 Windows 路径。`/X` 被误转成路径时，用 `//X` 或仅为当前命令设置 `MSYS_NO_PATHCONV=1`。
- `[[ ... ]]` 失败先核对解释器，`bad interpreter` 检查脚本首行和换行符。
- 一次性 ESM 探针用 `node --input-type=module -e '…'`。用目标仓库的 `package.json` 创建 `createRequire` 来解析项目依赖。动态导入 Windows 绝对路径先用 `pathToFileURL`。`node --check` 只验证语法。
