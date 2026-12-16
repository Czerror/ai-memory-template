#requires -Version 7.0
[CmdletBinding()]
param(
    [Parameter(Mandatory)] [string] $ScriptPath,
    [Parameter(Mandatory)] [string] $TaskDirectory,
    [Parameter(Mandatory)] [AllowEmptyCollection()] [AllowEmptyString()] [string[]] $Lines,
    [Parameter(Mandatory)] [ValidateRange(1, 2147483647)] [int] $TimeoutMs,
    [int] $OutputCodePage = 0,
    [int] $InputCodePage = 0
)

$ErrorActionPreference = 'Stop'
if (-not [IO.Path]::IsPathFullyQualified($ScriptPath) -or
    [IO.Path]::GetExtension($ScriptPath) -ne '.ps1' -or -not [IO.File]::Exists($ScriptPath)) {
    throw 'ScriptPath 须为已有 .ps1 文件的绝对路径'
}
if (-not [IO.Path]::IsPathFullyQualified($TaskDirectory) -or -not [IO.Directory]::Exists($TaskDirectory)) {
    throw 'TaskDirectory 须为已创建的任务目录绝对路径'
}

$startInfo = [Diagnostics.ProcessStartInfo]::new()
$startInfo.FileName = 'pwsh'
$startInfo.WorkingDirectory = $TaskDirectory
$startInfo.Environment['TEMP'] = $TaskDirectory
$startInfo.Environment['TMP'] = $TaskDirectory
$startInfo.UseShellExecute = $false
$startInfo.CreateNoWindow = $true
$startInfo.RedirectStandardInput = $true
$startInfo.RedirectStandardOutput = $true
$startInfo.RedirectStandardError = $true
$startInfo.StandardInputEncoding = [Text.Encoding]::GetEncoding(
    $InputCodePage, [Text.EncoderFallback]::ExceptionFallback, [Text.DecoderFallback]::ExceptionFallback
)
if ($startInfo.StandardInputEncoding.CodePage -eq 65001) {
    $startInfo.StandardInputEncoding = [Text.UTF8Encoding]::new($false, $true)
}
foreach ($line in $Lines) { [void]$startInfo.StandardInputEncoding.GetByteCount($line) }
$startInfo.StandardOutputEncoding = [Text.Encoding]::GetEncoding($OutputCodePage)
$startInfo.StandardErrorEncoding = $startInfo.StandardOutputEncoding
foreach ($argument in @('-NoProfile', '-File', $ScriptPath)) {
    $startInfo.ArgumentList.Add($argument)
}

$child = [Diagnostics.Process]::Start($startInfo)
try {
    $stdout = $child.StandardOutput.ReadToEndAsync()
    $stderr = $child.StandardError.ReadToEndAsync()
    foreach ($line in $Lines) { $child.StandardInput.WriteLine($line) }
    $child.StandardInput.Close()

    if (-not $child.WaitForExit($TimeoutMs)) {
        throw "PID $($child.Id) 未在时限内退出"
    }
    if (-not [Threading.Tasks.Task]::WaitAll(@($stdout, $stderr), $TimeoutMs)) {
        throw "PID $($child.Id) 输出流尚未关闭，请检查后代进程"
    }
    [pscustomobject]@{
        ProcessId = $child.Id
        ExitCode = $child.ExitCode
        StdOut = $stdout.Result
        StdErr = $stderr.Result
    }
} finally {
    try {
        if (-not $child.HasExited) {
            $child.Kill()
            if (-not $child.WaitForExit(5000)) { throw "未能确认 PID $($child.Id) 已退出" }
        }
    } finally {
        $child.Dispose()
    }
}
