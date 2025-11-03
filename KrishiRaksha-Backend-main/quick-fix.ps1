# Quick Fix Script - Run before deployment
Write-Host "=== Final Pre-Deployment Fixes ===" -ForegroundColor Cyan

# 1. Kill all port 3000 processes
Write-Host "`n1. Clearing port 3000..." -ForegroundColor Yellow
Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue | ForEach-Object {
    Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue
}
Start-Sleep -Seconds 1

# 2. Stop all Node processes
Write-Host "2. Stopping Node processes..." -ForegroundColor Yellow
Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 1

Write-Host "`n✅ All processes cleared!" -ForegroundColor Green
Write-Host "`nReady to deploy!" -ForegroundColor Cyan
