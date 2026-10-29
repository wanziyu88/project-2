$ErrorActionPreference = 'Stop'
$forestRoot = $PSScriptRoot
$forestUrl = 'http://127.0.0.1:5180/personal-forest-preview.html'
try {
  $forestResponse = Invoke-WebRequest -Uri $forestUrl -UseBasicParsing -TimeoutSec 2
  if ($forestResponse.StatusCode -eq 200 -and $forestResponse.Content -match 'personal-forest-root') {
    Start-Process $forestUrl
    exit 0
  }
} catch { }
try {
  $forestNode = (Get-Command node -ErrorAction Stop).Source
  if (-not (Test-Path -LiteralPath (Join-Path $forestRoot 'node_modules/vite/bin/vite.js'))) { throw 'Dependencies missing. Run npm install in the project folder first.' }
  $forestLog = Join-Path $forestRoot 'tmp'
  New-Item -ItemType Directory -Path $forestLog -Force | Out-Null
  Start-Process -FilePath $forestNode -ArgumentList @('node_modules/vite/bin/vite.js', '--config', 'vite.forest.config.ts') -WorkingDirectory $forestRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $forestLog 'forest-vite.log') -RedirectStandardError (Join-Path $forestLog 'forest-vite-error.log') | Out-Null
  for ($forestAttempt = 0; $forestAttempt -lt 30; $forestAttempt++) {
    Start-Sleep -Milliseconds 500
    try {
      $forestResponse = Invoke-WebRequest -Uri $forestUrl -UseBasicParsing -TimeoutSec 1
      if ($forestResponse.StatusCode -eq 200 -and $forestResponse.Content -match 'personal-forest-root') { Start-Process $forestUrl; exit 0 }
    } catch { }
  }
  throw 'Preview did not start. Check tmp/forest-vite-error.log; port 5180 may be in use.'
} catch {
  Write-Host $_.Exception.Message -ForegroundColor Red
  Read-Host 'Press Enter to close'
  exit 1
}
