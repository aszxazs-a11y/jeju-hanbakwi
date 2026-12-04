# 처음 한 번: 서버(api) · 웹(web) · 앱(app)에 필요한 것을 설치합니다.
#   실행:  .\scripts\setup.cmd      (또는 powershell -ExecutionPolicy Bypass -File scripts\setup.ps1)
# 다시 실행해도 괜찮습니다(이미 있는 것은 건너뛰거나 맞춰 줍니다).
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$env:PYTHONUTF8 = '1'

function Step($msg) { Write-Host "`n== $msg" -ForegroundColor Cyan }
function Need($cmd, $hint) {
  if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
    Write-Host "  '$cmd' 이(가) 없어요. $hint" -ForegroundColor Red
    exit 1
  }
}

Step '준비물 확인'
Need 'python' 'Python 3.12 이상을 설치하세요 (python.org).'
Need 'npm' 'Node.js 22 이상을 설치하세요 (nodejs.org).'
python --version
node --version

Step '서버(api): 가상환경 + 패키지'
Push-Location "$root\api"
if (-not (Test-Path '.venv\Scripts\python.exe')) { python -m venv .venv }
& .venv\Scripts\python.exe -m pip install -q -r requirements-dev.txt
if (-not (Test-Path '.env')) {
  Copy-Item '.env.example' '.env'
  Write-Host '  api\.env 를 새로 만들었어요. 메모장으로 열어 SUPABASE_URL · SUPABASE_SERVICE_ROLE_KEY · GEMINI_API_KEY 를 채우세요.' -ForegroundColor Yellow
}
Pop-Location

Step '웹(web): npm 패키지'
Push-Location "$root\web"
npm install --no-audit --no-fund
Pop-Location

Step '앱(app): Flutter 패키지 (Flutter 가 있을 때만)'
if (Get-Command 'flutter' -ErrorAction SilentlyContinue) {
  Push-Location "$root\app"
  flutter pub get
  if (-not (Test-Path 'env.json')) {
    Copy-Item 'env.example.json' 'env.json'
    Write-Host '  app\env.json 을 만들었어요(내 PC 서버를 부르는 설정). 배포 서버를 쓰려면 README 의 앱 부분을 보세요.' -ForegroundColor Yellow
  }
  Pop-Location
} else {
  Write-Host '  flutter 가 없어 앱은 건너뜁니다. (docs/start.md 의 앱 준비 참고)' -ForegroundColor Yellow
}

Step '끝. 이제 .\scripts\start.cmd 로 켜세요.'
