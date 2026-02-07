# Remote demo runner: sets env from .env.local then runs demo
$envFile = Join-Path $PSScriptRoot '.\.env.local'
$envFile2 = Join-Path (Split-Path $PSScriptRoot -Parent) '.env.local'
$found = $null
if (Test-Path $envFile) { $found = $envFile } elseif (Test-Path $envFile2) { $found = $envFile2 }
if ($found) {
  Get-Content $found | Where-Object { $_ -and ($_ -notmatch '^\s*#') } | ForEach-Object {
    $parts = $_ -split '=', 2
    if ($parts.Length -eq 2) {
      $name = $parts[0].Trim()
      $value = $parts[1].Trim()
      Write-Host "Setting env $name"
      Set-Item -Path "Env:\$name" -Value $value
    }
  }
} else {
  Write-Host '.env.local not found in repo root or script folder' -ForegroundColor Yellow
}

Write-Host "OPENCLAW_GATEWAY_URL=$($env:OPENCLAW_GATEWAY_URL)"
if ($env:OPENCLAW_GATEWAY_TOKEN) { Write-Host "OPENCLAW_GATEWAY_TOKEN=SET" } else { Write-Host "OPENCLAW_GATEWAY_TOKEN=MISSING" }

node .\scripts\create-and-run-task.js "Demo: build and test" "Run pipeline demo"
