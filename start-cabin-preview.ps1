$ErrorActionPreference = 'Stop'
$cabinRoot = $PSScriptRoot
$cabinUrl = 'http://127.0.0.1:5178/cabin-preview.html'
try {
  $response = Invoke-WebRequest -Uri $cabinUrl -UseBasicParsing -TimeoutSec 2
  if ($response.StatusCode -eq 200 -and $response.Content -match 'cabin-root') {
    Start-Process $cabinUrl
    exit 0
  }
} catch { }
try {
  $nodeExe = (Get-Command node -ErrorAction Stop).Source
  if (-not (Test-Path -LiteralPath (Join-Path $cabinRoot 'node_modules/vite/bin/vite.js'))) {
    throw 'Project dependencies missing. Run npm install in the project folder first.'
  }
  $logFolder = Join-Path $cabinRoot 'tmp'
  New-Item -ItemType Directory -Path $logFolder -Force | Out-Null
  Start-Process -FilePath $nodeExe -ArgumentList @('node_modules/vite/bin/vite.js', '--config', 'vite.cabin.config.ts') -WorkingDirectory $cabinRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logFolder 'cabin-vite.log') -RedirectStandardError (Join-Path $logFolder 'cabin-vite-error.log') | Out-Null
  for ($attempt = 0; $attempt -lt 30; $attempt++) {
    Start-Sleep -Milliseconds 500
    try {
      $response = Invoke-WebRequest -Uri $cabinUrl -UseBasicParsing -TimeoutSec 1
      if ($response.StatusCode -eq 200 -and $response.Content -match 'cabin-root') { Start-Process $cabinUrl; exit 0 }
    } catch { }
  }
  throw 'Preview did not start. Check tmp/cabin-vite-error.log; port 5178 may already be in use.'
} catch {
  Write-Host $_.Exception.Message -ForegroundColor Red
  Read-Host 'Press Enter to close'
  exit 1
}
