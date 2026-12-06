$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$atlasUrl = 'http://127.0.0.1:5173/'
try {
    $atlasResponse = Invoke-WebRequest -Uri $atlasUrl -TimeoutSec 2 -UseBasicParsing
    if ($atlasResponse.StatusCode -eq 200) { Write-Host "Atlas is running: $atlasUrl"; exit 0 }
} catch { }
$atlasVite = Join-Path $PSScriptRoot 'node_modules\vite\bin\vite.js'
if (-not (Test-Path -LiteralPath $atlasVite)) { throw 'Run npm install in the project folder first.' }
Start-Process -FilePath (Get-Command node).Source -ArgumentList @('"' + $atlasVite + '"', '--host', '127.0.0.1', '--port', '5173') -WorkingDirectory $PSScriptRoot -WindowStyle Hidden
Write-Host "Open in the built-in browser: $atlasUrl"
