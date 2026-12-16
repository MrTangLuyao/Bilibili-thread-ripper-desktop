#requires -Version 7.0
[CmdletBinding()]
param([switch]$Test)
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    $compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
    $wpf = Join-Path (Split-Path $compiler) 'WPF'
    $resources = Get-ChildItem -Path 'shared/*.js','src/*.js' -File | ForEach-Object {
        "/resource:$($_.FullName),$($_.Name)"
    }
    $options = @('/nologo','/codepage:65001','/optimize+','/platform:x64',
        '/win32icon:src\BTR.ico','/resource:src\BTR.ico,BTR.ico',
        "/r:$wpf\UIAutomationClient.dll","/r:$wpf\UIAutomationTypes.dll","/r:$wpf\WindowsBase.dll",
        '/r:System.Net.Http.dll','/r:System.Web.Extensions.dll','/r:System.Management.dll',
        '/r:System.Drawing.dll','/r:System.Windows.Forms.dll')
    if ($Test) {
        $checks = Join-Path $PSScriptRoot ("test\_tmp_window_{0}.exe" -f [Guid]::NewGuid().ToString('N'))
        try {
            & $compiler @options /target:exe /main:WindowChecks "/out:$checks" 'src\*.cs' 'test\WindowChecks.cs'
            if ($LASTEXITCODE) { throw '未能編譯視窗測試。' }
            & $checks
            if ($LASTEXITCODE) { throw '視窗測試未通過。' }
        } finally {
            if (Test-Path -LiteralPath $checks) { Remove-Item -LiteralPath $checks }
        }
        node --test --test-concurrency=2 --test-reporter=spec test/*.test.cjs
        if ($LASTEXITCODE) { throw '測試未通過。' }
    }
    & $compiler @options /target:winexe '/out:BTR.exe' @resources 'src\*.cs'
    if ($LASTEXITCODE) { throw '未能產生 BTR.exe。' }
    Get-Item -LiteralPath 'BTR.exe' | Select-Object Name, Length
} finally { Pop-Location }
