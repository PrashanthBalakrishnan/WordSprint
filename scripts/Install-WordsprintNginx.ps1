[CmdletBinding()]
param(
    [string]$RepositoryRoot = (Split-Path -Parent $PSScriptRoot),
    [string]$NginxRoot = 'C:\nginx',
    [int]$AppPort = 0
)

$ErrorActionPreference = 'Stop'

if ($AppPort -eq 0 -and -not [string]::IsNullOrWhiteSpace($env:APP_PORT)) {
    $AppPort = [int]$env:APP_PORT
}
if ($AppPort -eq 0) {
    $AppPort = 3100
}
if ($AppPort -lt 1 -or $AppPort -gt 65535) {
    throw "APP_PORT must be between 1 and 65535; received $AppPort."
}

$nginxExe = Join-Path $NginxRoot 'nginx.exe'
$templatePath = Join-Path $RepositoryRoot 'nginx\wordsprint.location.conf.template'
$includeDirectory = Join-Path $NginxRoot 'conf\includes'
$configPath = Join-Path $includeDirectory 'wordsprint.conf'
$timestamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$backupPath = "$configPath.backup-$timestamp"

if (-not (Test-Path $nginxExe -PathType Leaf)) {
    throw "Nginx was not found at '$nginxExe'. Pass -NginxRoot with the installed location."
}
if (-not (Test-Path $templatePath -PathType Leaf)) {
    throw "Nginx template was not found at '$templatePath'."
}

New-Item -ItemType Directory -Path $includeDirectory -Force | Out-Null
$configuration = (Get-Content -Path $templatePath -Raw).Replace('__APP_PORT__', "$AppPort")
$hadPreviousConfiguration = Test-Path $configPath -PathType Leaf

if ($hadPreviousConfiguration) {
    Copy-Item -Path $configPath -Destination $backupPath
}

try {
    Set-Content -Path $configPath -Value $configuration -Encoding ASCII
    Push-Location $NginxRoot
    try {
        & $nginxExe -p "$NginxRoot\" -t
        if ($LASTEXITCODE -ne 0) {
            throw "nginx -t failed."
        }

        & $nginxExe -p "$NginxRoot\" -s reload
        if ($LASTEXITCODE -ne 0) {
            throw "Nginx reload failed."
        }
    }
    finally {
        Pop-Location
    }
}
catch {
    if ($hadPreviousConfiguration) {
        Copy-Item -Path $backupPath -Destination $configPath -Force
    }
    else {
        Remove-Item -Path $configPath -Force -ErrorAction SilentlyContinue
    }
    throw
}

Write-Host "Installed '$configPath' for http://127.0.0.1:$AppPort and reloaded Nginx."
if ($hadPreviousConfiguration) {
    Write-Host "Previous configuration: $backupPath"
}
