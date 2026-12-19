# PowerShell 交互式菜单与启动器

编写含 `Read-Host` 的菜单或后台服务启动器时参考本页。命令执行与权限边界见 [SKILL.md](../SKILL.md)。

## 输入与退出

无人值守菜单须有明确的退出条件。重定向的输入读完后可能立即遇到 EOF。下例约定空输入即退出，因此与 EOF 一并处理。

```powershell
$ErrorActionPreference = 'Stop'
$quit = $false
while (-not $quit) {
    Show-Menu
    $key = "$(Read-Host '  请选择')".Trim()
    switch ($key) {
        '1' { Start-Thing }
        '0' { $quit = $true }
        ''  { $quit = $true }
        default { Start-Sleep -Seconds 1 }
    }
}
```

- `switch` 中的 `break` 只退出当前 `switch`，退出外层 `while` 可用示例中的标志位。
- `Read-Host` 遇到 EOF 可能返回 `$null`。用字符串插值后再调用 `Trim()`。若空输入和 EOF 行为不同，须在转换前区分。
- 刷新前确认输出是否指向交互式终端。重定向时避免调用依赖控制台的 `Clear-Host`，保留状态变化供核对。

## 后台服务

按[服务与进程](../SKILL.md#服务与进程)启动、验收和清理。用 `Start-Process -WindowStyle Hidden -PassThru` 隐藏启动并保留进程对象。路径含空格时核对实际参数边界，必要时用 `ProcessStartInfo.ArgumentList` 逐项传入。

用本次实例的输出核对状态。可能含凭据时只提取必要的非敏感字段，不直接落盘或回显。

## 验证

- [输入序列验证](test-harness.md#1-重定向输入)覆盖无人值守路径，核对实际执行分支、取消效果与退出码。
- [界面与服务验证](test-harness.md#2-交互与收尾)按项目要求使用隔离环境。未验证真实交互时明确说明覆盖范围。
