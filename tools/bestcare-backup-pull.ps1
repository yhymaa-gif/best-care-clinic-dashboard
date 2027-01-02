# سحب النسخ الاحتياطية لداشبورد أفضل عناية إلى هذا اللابتوب (تشغيل يومي عبر «جدولة المهام» في ويندوز).
# الملفات مشفّرة ولا تُفتح إلا بمفتاح BACKUP_ENCRYPTION_KEY. هذا الملف لا يحوي أي سر:
# رمز السحب يُقرأ من ملف token.txt بجانبه (سطر واحد)، ولا يُكتب في أي مكان آخر.
param(
  [string]$Site = 'https://bestcaredentalclinicsdash.netlify.app',
  [string]$Folder = (Join-Path $env:USERPROFILE 'BestCare-Backups')
)
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
New-Item -ItemType Directory -Force -Path $Folder | Out-Null
$log = Join-Path $Folder 'backup-log.txt'
function Note($text) { Add-Content -Path $log -Value ("{0}  {1}" -f (Get-Date -Format 'yyyy-MM-dd HH:mm'), $text) -Encoding UTF8 }
try {
  $tokenFile = Join-Path $Folder 'token.txt'
  if (-not (Test-Path $tokenFile)) { throw 'token.txt غير موجود في مجلد النسخ' }
  $token = (Get-Content -Path $tokenFile -TotalCount 1).Trim()
  $headers = @{ 'x-backup-token' = $token }
  $dates = (Invoke-RestMethod -Uri "$Site/api/backup-export?list=1" -Headers $headers -TimeoutSec 60).dates
  $new = 0
  foreach ($date in $dates) {
    $target = Join-Path $Folder "bestcare-backup-$date.bcbk"
    if (Test-Path $target) { continue }
    $temp = "$target.part"
    $response = Invoke-WebRequest -Uri "$Site/api/backup-export?date=$date" -Headers $headers -OutFile $temp -PassThru -TimeoutSec 180 -UseBasicParsing
    $expected = [string]$response.Headers['x-backup-sha256']
    $actual = (Get-FileHash -Path $temp -Algorithm SHA256).Hash.ToLower()
    if ($expected -and ($expected.ToLower() -ne $actual)) { Remove-Item $temp -Force; throw "تحقق الملف فشل لتاريخ $date" }
    Move-Item -Path $temp -Destination $target -Force
    $new += 1
  }
  # الاحتفاظ على اللابتوب: آخر 60 ملفًا. الأقدم ينتقل إلى مجلد old ولا يُحذف.
  $files = Get-ChildItem -Path $Folder -Filter 'bestcare-backup-*.bcbk' | Sort-Object Name -Descending
  if ($files.Count -gt 60) {
    $old = Join-Path $Folder 'old'; New-Item -ItemType Directory -Force -Path $old | Out-Null
    $files | Select-Object -Skip 60 | ForEach-Object { Move-Item -Path $_.FullName -Destination $old -Force }
  }
  Note "نجح: ملفات جديدة $new، المجموع $($files.Count)"
} catch {
  Note "فشل: $($_.Exception.Message)"
  exit 1
}
