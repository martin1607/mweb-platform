# Abre una ventana de PowerShell por cada servicio
$root = $PSScriptRoot
$services = @("identity", "catalog", "enrollments", "assessments", "payments", "certificates")

foreach ($s in $services) {
    $dir = Join-Path $root "services\$s"
    if (-not (Test-Path $dir)) {
        Write-Host "No existe la carpeta $dir (se omite)" -ForegroundColor Yellow
        continue
    }
    if (-not (Test-Path (Join-Path $dir "node_modules"))) {
        Write-Host "$s no tiene node_modules: ejecuta 'npm install' en esa carpeta" -ForegroundColor Yellow
        continue
    }
    Start-Process powershell -ArgumentList @(
        "-NoExit",
        "-Command",
        "`$Host.UI.RawUI.WindowTitle = '$s'; Set-Location '$dir'; npm run start:dev"
    )
    Write-Host "Iniciando $s..." -ForegroundColor Green
    Start-Sleep -Milliseconds 800
}