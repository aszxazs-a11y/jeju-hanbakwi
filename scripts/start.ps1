# 서버(api · 8000)와 웹(web · 3000)을 뒤에서 켭니다. 창을 닫아도 계속 돌아가고, 끌 때는 stop.
#   실행:  .\scripts\start.cmd
# 기록(로그)은 .run\api.log · .run\web.log 에 쌓입니다. 문제가 생기면 그 파일 끝을 보세요.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$run = Join-Path $root '.run'
New-Item -ItemType Directory -Force $run | Out-Null

function PortBusy($port) {
  [bool](Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
}

# 응답이 올 때까지 기다림(웹은 처음 켤 때 화면을 만드느라 오래 걸림)
function WaitUrl($url, $seconds) {
  $until = (Get-Date).AddSeconds($seconds)
  while ((Get-Date) -lt $until) {
    try {
      $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 5
      if ($r.StatusCode -lt 500) { return $true }
    } catch { Start-Sleep -Seconds 2 }
  }
  return $false
}

if (-not (Test-Path "$root\api\.venv\Scripts\python.exe") -or -not (Test-Path "$root\web\node_modules")) {
  Write-Host '설치가 아직 안 됐어요. 먼저 .\scripts\setup.cmd 를 실행하세요.' -ForegroundColor Red
  exit 1
}

# 서버(api)
if (PortBusy 8000) {
  Write-Host '서버: 8000 번이 이미 켜져 있어요(그대로 씀).' -ForegroundColor Yellow
} else {
  $env:PYTHONUTF8 = '1'
  Start-Process -FilePath "$root\api\.venv\Scripts\python.exe" `
    -ArgumentList '-m', 'uvicorn', 'main:app', '--port', '8000' `
    -WorkingDirectory "$root\api" -WindowStyle Hidden `
    -RedirectStandardOutput "$run\api.log" -RedirectStandardError "$run\api.err.log"
  Write-Host '서버: 켜는 중...'
}

# 웹(web)
if (PortBusy 3000) {
  Write-Host '웹: 3000 번이 이미 켜져 있어요(그대로 씀).' -ForegroundColor Yellow
} else {
  Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', 'npm run dev' `
    -WorkingDirectory "$root\web" -WindowStyle Hidden `
    -RedirectStandardOutput "$run\web.log" -RedirectStandardError "$run\web.err.log"
  Write-Host '웹: 켜는 중... (처음엔 30초쯤 걸려요)'
}

$api = WaitUrl 'http://localhost:8000/health' 60
$web = WaitUrl 'http://localhost:3000' 120

Write-Host ''
if ($api) { Write-Host '  서버  http://localhost:8000/docs' -ForegroundColor Green } else { Write-Host '  서버가 응답하지 않아요 → .run\api.err.log 확인' -ForegroundColor Red }
if ($web) { Write-Host '  웹    http://localhost:3000' -ForegroundColor Green } else { Write-Host '  웹이 응답하지 않아요 → .run\web.log 확인' -ForegroundColor Red }
Write-Host '  끄기  .\scripts\stop.cmd'
if (-not ($api -and $web)) { exit 1 }
