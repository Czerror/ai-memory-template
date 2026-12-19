# PowerShell 子进程验证

## 1 重定向输入

[Invoke-MenuProbe.ps1](../scripts/Invoke-MenuProbe.ps1) 仅用于已核实且获准运行的短菜单。先确认脚本能在隔离目录安全运行，且不创建常驻服务。只传少量预定输入，不传凭据。需实时应答时不用此脚本。

以下独立调用要求 PowerShell 7。`$SkillDir` 指向本技能目录，`$Script` 为菜单脚本绝对路径，`$Task` 为已建任务目录。先确认菜单接受示例输入且输出不含敏感信息。

```powershell
$ErrorActionPreference = 'Stop'
$result = & "$SkillDir\scripts\Invoke-MenuProbe.ps1" -ScriptPath $Script -TaskDirectory $Task -Lines @('2', 'y', '0') -TimeoutMs 10000
$result.StdOut
$result.StdErr
exit $result.ExitCode
```

每组输入启动独立的无窗口 `pwsh`，并行读两路输出，写完即关闭标准输入。对照输出、退出码和实际状态变化验收。交互会话中直接检查 `$result` 各字段。

输入输出默认用系统代码页。按菜单编码分别指定 `-InputCodePage` 和 `-OutputCodePage`。读写均为 UTF-8 时加 `-InputCodePage 65001 -OutputCodePage 65001`。无法编码的输入在启动前报错，避免字符被替换。

按菜单行为覆盖正常退出、进入子菜单后取消、非法选项、空行 `@('')` 和直接 EOF `@()`。

进程退出与输出流关闭各限时 `TimeoutMs`。异常时脚本只终止自己启动且仍在运行的直接子进程，确认退出后释放句柄。若输出流仍未关闭，检查后代是否持有管道。

## 2 交互与收尾

- 重定向不能证明真实键盘输入、双击启动或窗口可见性。`MainWindowHandle` 为零也不能证明窗口隐藏。仅在获准的独立环境验证界面，不抢焦点、不向前台发送键鼠输入。条件不足就说明未验证范围。
- 常驻服务另按[服务与进程](../SKILL.md#服务与进程)验证。检查端口 `0` 是否回退到配置值，预先占用再释放的端口可能被其他进程抢占。
