$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$BackendDir = Join-Path $RootDir "backend"
$FrontendDir = Join-Path $RootDir "frontend"

Write-Host "Starting CareerConnect AI on ports 8001 (API) and 5173 (UI)..." -ForegroundColor Cyan

# Start FastAPI backend in a new PowerShell window
$backendProc = Start-Process powershell -PassThru -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$BackendDir'; python -m uvicorn app.main:app --reload --port 8001"
)

# Start Vite frontend in a new PowerShell window
$frontendProc = Start-Process powershell -PassThru -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$FrontendDir'; npm run dev"
)

Start-Sleep -Seconds 6
Start-Process "http://localhost:5173"

Write-Host "Backend running on http://127.0.0.1:8001 (PID $($backendProc.Id))" -ForegroundColor Green
Write-Host "Frontend running on http://localhost:5173 (PID $($frontendProc.Id))" -ForegroundColor Green
