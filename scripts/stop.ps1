# start 로 켠 서버(8000)와 웹(3000)을 끕니다. 그 번호를 쓰는 프로그램과 딸린 프로그램까지 함께 끕니다.
#   실행:  .\scripts\stop.cmd
$ports = @{ 8000 = '서버'; 3000 = '웹' }
foreach ($port in $ports.Keys) {
  $pids = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue |
    Select-Object -ExpandProperty OwningProcess -Unique
  if (-not $pids) {
    Write-Host "$($ports[$port]): 꺼져 있어요."
    continue
  }
  foreach ($p in $pids) {
    # /T: 딸린 프로그램까지(웹은 node 가 여러 개 뜸)
    taskkill /PID $p /T /F | Out-Null
  }
  Write-Host "$($ports[$port]): 껐어요 ($port)." -ForegroundColor Green
}
