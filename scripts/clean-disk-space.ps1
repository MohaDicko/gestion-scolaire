# Script sécurisé de libération d'espace disque (caches de développement uniquement)
Write-Host "=== Vérification espace disque avant nettoyage ===" -ForegroundColor Cyan
$before = [math]::Round((Get-PSDrive C).Free / 1GB, 2)
Write-Host "Espace libre avant : $before Go"

$cleanPaths = @(
  "$env:LOCALAPPDATA\npm-cache",
  "$env:LOCALAPPDATA\Yarn\Cache",
  "$env:LOCALAPPDATA\pnpm\store",
  "$env:LOCALAPPDATA\NuGet\v3-cache",
  "$env:LOCALAPPDATA\ms-playwright",
  ".\.next\cache",
  ".\test-results",
  ".\playwright-report"
)

foreach ($p in $cleanPaths) {
  if (Test-Path $p) {
    Remove-Item -Path $p -Recurse -Force -ErrorAction SilentlyContinue
    Write-Host "  [OK] Purgé : $p" -ForegroundColor Green
  }
}

Get-ChildItem "$env:LOCALAPPDATA\Temp" -Force -ErrorAction SilentlyContinue |
  Remove-Item -Recurse -Force -ErrorAction SilentlyContinue

$after = [math]::Round((Get-PSDrive C).Free / 1GB, 2)
$gain = [math]::Round($after - $before, 2)
Write-Host "=== Terminé : $after Go libres (+$gain Go récupérés) ===" -ForegroundColor Cyan
