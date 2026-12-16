# PowerShell 子进程验证

## 1 重定向输入

[Invoke-MenuProbe.ps1](../scripts/Invoke-MenuProbe.ps1) 用于已核实、获准运行的短菜单脚本。只传少量预定输入，先确认脚本在隔离目录中运行安全，且不会创建常驻服务。不传凭据，不用它驱动必须实时应答的程序。

在 PowerShell 7 中，`$SkillDir` 指向本技能目录，`$Script` 为菜单脚本绝对路径，`$Task` 为已创建的任务目录。下面的独立调用假设菜单接受该输入，输出已确认不含敏感信息。

```powershell
$ErrorActionPreference = 'Stop'
$result = & "$SkillDir\scripts\Invoke-MenuProbe.ps1" -ScriptPath $Script -TaskDirectory $Task -Lines @('2', 'y', '0') -TimeoutMs 10000
$result.StdOut
$result.StdErr
exit $result.ExitCode
```

每组输入启动独立的无窗口 `pwsh`，并行读两路输出，写完即关闭标准输入。对照输出、退出码和实际状态变化验收。交互会话中直接检查 `$result` 各字段。

输入和输出默认使用系统代码页。按目标菜单实际编码分别指定 `-InputCodePage` 和 `-OutputCodePage`。例如菜单读写均为 UTF-8 时加 `-InputCodePage 65001 -OutputCodePage 65001`。输入无法编码时在启动前报错，避免测试到被替换的字符。

按菜单行为覆盖正常退出、进入子菜单后取消、非法选项、空行 `@('')` 和直接 EOF `@()`。进程退出和输出流关闭分别限时 `TimeoutMs`。异常时脚本只终止自己启动且仍在运行的直接子进程，确认退出后释放句柄。若输出流仍未关闭，检查是否有后代持有管道。

## 2 交互与收尾

- 重定向不能证明实际键盘输入、双击启动或窗口可见性。`MainWindowHandle` 为零也不能证明窗口隐藏。只在获准的独立环境验证真实界面，不抢焦点、不向前台发送键鼠输入。缺少条件时说明未验证范围。
- 常驻服务另按[服务与进程](../SKILL.md#服务与进程)验证。检查端口 `0` 是否回退到配置值，预先占用再释放的端口可能被其他进程抢占。
