[CmdletBinding()]
param(
    [string]$RepositoryRoot = (Split-Path -Parent $PSScriptRoot),
    [string]$DeployRoot = $env:DEPLOY_ROOT,
    [int]$AppPort = 0,
    [string]$PublicHealthUrl = $env:PUBLIC_HEALTH_URL
)

$ErrorActionPreference = 'Stop'

if ([string]::IsNullOrWhiteSpace($DeployRoot)) {
    $DeployRoot = 'C:\WordSprint'
}
if ($AppPort -eq 0 -and -not [string]::IsNullOrWhiteSpace($env:APP_PORT)) {
    $AppPort = [int]$env:APP_PORT
}
if ($AppPort -eq 0) {
    $AppPort = 3100
}
if ($AppPort -lt 1 -or $AppPort -gt 65535) {
    throw "APP_PORT must be between 1 and 65535; received $AppPort."
}
if ([string]::IsNullOrWhiteSpace($PublicHealthUrl)) {
    $PublicHealthUrl = 'http://127.0.0.1/wordsprint/health.txt'
}

$releasesRoot = Join-Path $DeployRoot 'releases'
$currentPath = Join-Path $DeployRoot 'current'
$logsRoot = Join-Path $DeployRoot 'logs'
$releaseName = Get-Date -Format 'yyyyMMdd-HHmmss-fff'
$releasePath = Join-Path $releasesRoot $releaseName
$previousPath = $null
$expectedHealth = 'wordsprint-ok'

function Assert-Command {
    param([string]$Name)

    if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
        throw "Required command '$Name' was not found on PATH."
    }
}

function Invoke-Pm2 {
    param([string[]]$Arguments)

    & pm2 @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "pm2 $($Arguments -join ' ') failed with exit code $LASTEXITCODE."
    }
}

function Start-Pm2Release {
    param([string]$ReleasePath)

    & pm2 describe wordsprint *> $null
    if ($LASTEXITCODE -eq 0) {
        Invoke-Pm2 @('delete', 'wordsprint')
    }

    Invoke-Pm2 @(
        'start',
        (Join-Path $ReleasePath 'ecosystem.config.cjs'),
        '--env',
        'production',
        '--update-env'
    )
}

function Remove-CurrentRelease {
    if (-not (Test-Path $currentPath)) {
        return
    }

    $currentItem = Get-Item -LiteralPath $currentPath -Force
    $isJunction = (($currentItem.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0)
    if (-not $isJunction) {
        throw "Refusing to replace '$currentPath' because it is not a junction."
    }

    [IO.Directory]::Delete($currentItem.FullName)
}

function Set-CurrentRelease {
    param([string]$TargetPath)

    if (-not (Test-Path $TargetPath -PathType Container)) {
        throw "Release path '$TargetPath' does not exist."
    }

    Remove-CurrentRelease
    New-Item -ItemType Junction -Path $currentPath -Target $TargetPath -Confirm:$false | Out-Null
}

function Assert-Health {
    param(
        [string]$Url,
        [int]$Attempts = 10
    )

    for ($attempt = 1; $attempt -le $Attempts; $attempt++) {
        try {
            $response = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 5
            if ($response.StatusCode -eq 200 -and $response.Content.Trim() -eq $expectedHealth) {
                Write-Host "Health check passed: $Url"
                return
            }
        }
        catch {
            if ($attempt -eq $Attempts) {
                throw "Health check failed for '$Url': $($_.Exception.Message)"
            }
        }

        Start-Sleep -Seconds 2
    }

    throw "Health check failed for '$Url'. Expected HTTP 200 with '$expectedHealth'."
}

Assert-Command 'node'
Assert-Command 'pm2'

foreach ($requiredPath in @(
    'dist',
    'server\static-server.mjs',
    'server\start-server.mjs',
    'ecosystem.config.cjs'
)) {
    if (-not (Test-Path (Join-Path $RepositoryRoot $requiredPath))) {
        throw "Required build output '$requiredPath' was not found under '$RepositoryRoot'."
    }
}

New-Item -ItemType Directory -Path $releasesRoot, $logsRoot -Force | Out-Null
New-Item -ItemType Directory -Path $releasePath -Force -Confirm:$false | Out-Null

Copy-Item -Path (Join-Path $RepositoryRoot 'dist') -Destination $releasePath -Recurse
Copy-Item -Path (Join-Path $RepositoryRoot 'server') -Destination $releasePath -Recurse
Copy-Item -Path (Join-Path $RepositoryRoot 'ecosystem.config.cjs') -Destination $releasePath

if (Test-Path $currentPath) {
    $previousPath = (Get-Item -Path $currentPath).Target | Select-Object -First 1
}

$directHealthUrl = "http://127.0.0.1:$AppPort/wordsprint/health.txt"
$environmentDeployRoot = $DeployRoot

try {
    Set-CurrentRelease -TargetPath $releasePath

    $env:DEPLOY_ROOT = $environmentDeployRoot
    $env:APP_PORT = "$AppPort"
    Start-Pm2Release -ReleasePath $releasePath
    Invoke-Pm2 @('save')

    Assert-Health -Url $directHealthUrl
    Assert-Health -Url $PublicHealthUrl
}
catch {
    $originalError = $_.Exception.Message
    Write-Warning "Deployment failed: $originalError"

    try {
        if ($previousPath -and (Test-Path $previousPath -PathType Container)) {
            Set-CurrentRelease -TargetPath $previousPath
            $env:DEPLOY_ROOT = $environmentDeployRoot
            $env:APP_PORT = "$AppPort"
            Start-Pm2Release -ReleasePath $previousPath
            Invoke-Pm2 @('save')
            Assert-Health -Url $directHealthUrl
            Assert-Health -Url $PublicHealthUrl
            Write-Warning "Rolled back to '$previousPath'."
        }
        else {
            & pm2 delete wordsprint
            Remove-CurrentRelease
            Write-Warning 'No previous release existed; the failed PM2 process was removed.'
        }
    }
    catch {
        throw "Deployment and rollback both failed. Original error: $originalError Rollback error: $($_.Exception.Message)"
    }

    throw
}

Get-ChildItem -Path $releasesRoot -Directory |
    Sort-Object LastWriteTime -Descending |
    Select-Object -Skip 5 |
    ForEach-Object {
        Remove-Item -LiteralPath $_.FullName -Recurse -Force -Confirm:$false
    }

Write-Host "WordSprint release '$releaseName' is active."
