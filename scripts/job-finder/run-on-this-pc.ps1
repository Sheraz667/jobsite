# Runs the NJP job finder from this computer (a Pakistani connection reaches NJP reliably, unlike
# GitHub's servers). Windows Task Scheduler calls this daily and at log-on; see register-task.ps1.
# Reads the token from automation/ai-drafts-secret.local (never committed) and appends the result
# to automation/job-finder.log.local.
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
Set-Location $repo
$log = Join-Path $repo 'automation/job-finder.log.local'

function Write-Log($text) { Add-Content -Path $log -Value "[$(Get-Date -Format 'yyyy-MM-dd HH:mm')] $text" }

try {
  $secretFile = Join-Path $repo 'automation/ai-drafts-secret.local'
  if (-not (Test-Path $secretFile)) { Write-Log 'Token file automation/ai-drafts-secret.local is missing.'; exit 1 }
  $env:AI_DRAFTS_TOKEN = ((Get-Content $secretFile)[5]).Trim()
  $env:NODE_EXTRA_CA_CERTS = Join-Path $repo 'automation/certs/official-sites-intermediates.pem'

  # Wait up to 5 minutes for the internet after the computer starts.
  for ($i = 0; $i -lt 10; $i++) {
    try { Invoke-WebRequest -Uri 'https://pakjobinfo.com/ads.txt' -UseBasicParsing -TimeoutSec 20 | Out-Null; break } catch { Start-Sleep -Seconds 30 }
  }

  $output = & node scripts/job-finder/njp.mjs --limit 15 2>&1 | Out-String
  Write-Log ($output.Trim())
  exit $LASTEXITCODE
} catch {
  Write-Log "Error: $($_.Exception.Message)"
  exit 1
}
