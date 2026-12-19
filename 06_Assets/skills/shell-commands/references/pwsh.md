# PowerShell

## 命令与临时目录

以下示例用于独立 PowerShell 调用。项目须已声明 `test`，`$Repo` 和已创建的 `$Task` 均为绝对路径。

```powershell
$ErrorActionPreference = 'Stop'
$env:TEMP = $env:TMP = $Task
pnpm --dir "$Repo" test
$testExit = $LASTEXITCODE
exit $testExit
```

- 原生程序的退出码按[输入与输出](../SKILL.md#输入与输出)保留。交互会话直接报告保存的值，避免退出宿主。
- cmdlet 用 `-ErrorAction Stop` 遇错中止，避免误读上个原生程序的 `$LASTEXITCODE`。用 .NET 启动子进程时，退出后读 `ExitCode`，见[子进程验证](test-harness.md)。
- 大文件用 `Get-Content -TotalCount` 或 `-Tail` 限行。参数数组、splatting、嵌套引号可查[通用调用规范](https://github.com/Misaka-Mikoto-Tech/agent-skills/blob/deebffbeb949b12676124249b78e136e0db3fec2/skills/powershell-safe-invocation/SKILL.md)。

## 只读核对端口

```powershell
$listeners = Get-NetTCPConnection -LocalPort $Port -State Listen
foreach ($listener in $listeners) {
    $ownerId = $listener.OwningProcess
    Get-CimInstance Win32_Process -Filter "ProcessId=$ownerId" |
        Select-Object ProcessId, ParentProcessId, Name, CreationDate
}
```

PID 可能复用，逐项比对本次启动记录。CIM 的 `CreationDate` 已是 `DateTime` 时直接比较。区分无监听、权限不足和查询失败。

## 删除前核对

用 `Resolve-Path -LiteralPath` 核实路径和授权范围，不能仅比对字符串前缀。沿原路径从根目录逐级检查到目标，用 `Get-Item -LiteralPath '<待查绝对路径>' -Force -ErrorAction Stop` 核对 `Attributes` 和 `LinkType`。

整删非空目录前，用 `Get-ChildItem -LiteralPath '<已核实的目录绝对路径>' -Recurse -Force -Attributes ReparsePoint -ErrorAction Stop` 检查内部重解析点，不跟随链接。发现符号链接、目录联接、无法判定的重解析点或检查未完整成功时，保留并报告。核对、删除、复查分别调用。

每次只删一个已核实的目标路径。命令固定以 `Remove-Item -LiteralPath '<已核实的完整绝对路径>'` 开头，单引号内直接写路径原文；已核实边界且内部无链接的非空目录可加 `-Recurse`（只读项按需加 `-Force`），禁止递归遍历批量删除。删除命令不得传入环境变量或其他变量，不插值、不拼接。单独执行，删后复查。工作树另见 [Windows 临时工作树](../SKILL.md#windows-临时工作树)。

## 常见解析问题

| 现象 | 处理 |
|---|---|
| 中文输出乱码 | 对已确认的 UTF-8 文件，用 `rg -n -m 40 "^" -- "$file"` 或 Node 按 UTF-8 读取并核对原文。先排查终端编码，保留源文件。 |
| `An empty pipe element is not allowed` | 先用变量接收 `foreach` 的结果再格式化，或用 `ForEach-Object` |
| `Read-Host` 后调用 `Trim()` 报空值 | 按[菜单约定](interactive-script.md)区分 EOF 与空输入 |
| `switch` 的 `break` 没有退出外层循环 | 用退出标志或带标签的 `break` |
| 嵌套引号拆散参数 | 传参数数组或逐项填入 `ProcessStartInfo.ArgumentList`，长文本用 here-string |
| `\t`、`\n` 未转义 | PowerShell 用反引号转义，路径中的反斜杠按字面保留 |
