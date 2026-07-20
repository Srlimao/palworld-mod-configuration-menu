# Start-Dev.ps1
# Script to install dependencies and run both backend and frontend development servers concurrently in separate windows.

# Ensure script runs from the project root
$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Definition
if ($ProjectRoot) {
    Set-Location $ProjectRoot
}

# 1. Install Backend Dependencies if needed
if (-not (Test-Path "backend\node_modules")) {
    Write-Host "Backend node_modules not found. Installing backend dependencies..." -ForegroundColor Yellow
    Start-Process powershell -Wait -ArgumentList "-NoProfile", "-Command", "cd backend; npm install"
}

# 2. Install React App Dependencies if needed
if (-not (Test-Path "react-app\node_modules")) {
    Write-Host "React App node_modules not found. Installing React App dependencies..." -ForegroundColor Yellow
    Start-Process powershell -Wait -ArgumentList "-NoProfile", "-Command", "cd react-app; npm install"
}

# 3. Launch Backend Dev Server (Port 3000)
Write-Host "Launching Backend Server in a new window..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-NoProfile", "-Command", "cd backend; Write-Host 'Starting Backend...'; npm run dev"

# 4. Launch React App Dev Server (Port 5173)
Write-Host "Launching React Configurator App in a new window..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-NoProfile", "-Command", "cd react-app; Write-Host 'Starting Frontend...'; npm run dev"

Write-Host "`nSuccessfully initiated both dev servers!" -ForegroundColor Cyan
Write-Host "Backend is listening on: http://localhost:3000" -ForegroundColor Cyan
Write-Host "React App is running on: http://localhost:5173" -ForegroundColor Cyan
