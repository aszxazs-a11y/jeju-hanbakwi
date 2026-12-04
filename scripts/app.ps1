# 앱을 안드로이드 에뮬레이터에서 켭니다. 에뮬레이터가 꺼져 있으면 먼저 켭니다.
#   실행:  .\scripts\app.cmd            (app\env.json 의 서버 주소 사용)
# 앱이 뜬 터미널에서 r = 다시 그리기, R = 처음부터 다시, q = 끄기.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot

if (-not (Get-Command 'flutter' -ErrorAction SilentlyContinue)) {
  Write-Host 'flutter 가 없어요. docs/start.md 의 앱 준비를 먼저 하세요.' -ForegroundColor Red
  exit 1
}
if (-not (Test-Path "$root\app\env.json")) {
  Write-Host 'app\env.json 이 없어요. .\scripts\setup.cmd 를 먼저 실행하세요.' -ForegroundColor Red
  exit 1
}

# 켜진 에뮬레이터가 없으면 첫 번째 에뮬레이터를 켬
$devices = flutter devices 2>$null | Select-String 'emulator-'
if (-not $devices) {
  $first = flutter emulators 2>$null | Select-String '•' | Select-Object -First 1
  if (-not $first) {
    Write-Host '만들어 둔 에뮬레이터가 없어요. Android Studio > Device Manager 에서 하나 만드세요.' -ForegroundColor Red
    exit 1
  }
  $id = ($first.Line -split '•')[0].Trim()
  Write-Host "에뮬레이터 켜는 중: $id (1~2분)"
  flutter emulators --launch $id
  $until = (Get-Date).AddMinutes(3)
  while (-not (flutter devices 2>$null | Select-String 'emulator-') -and (Get-Date) -lt $until) { Start-Sleep -Seconds 5 }
}

Set-Location "$root\app"
flutter run --dart-define-from-file=env.json
