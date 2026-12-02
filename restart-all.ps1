# Reinicia todo el proyecto: Docker, 6 servicios (con logs en archivo) y frontend
$root = $PSScriptRoot
Set-Location $root

Write-Host "1/5 Cerrando procesos de Node anteriores..." -ForegroundColor Cyan
Stop-Process -Name node -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

Write-Host "2/5 Reiniciando contenedores..." -ForegroundColor Cyan
docker compose down
New-Item -ItemType Directory -Force -Path (Join-Path $root "logs") | Out-Null
Get-ChildItem (Join-Path $root "logs") -Filter *.log -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue
docker compose up -d
if ($LASTEXITCODE -ne 0) {
    Write-Host "Docker no pudo arrancar. Abre Docker Desktop y espera a que diga 'Engine running'." -ForegroundColor Red
    exit 1
}

Write-Host "3/5 Esperando a Postgres, Redis y RabbitMQ..." -ForegroundColor Cyan
$checks = @(
    @{ Name = "Postgres";  Cmd = { docker exec mweb-postgres pg_isready -U postgres 2>$null } },
    @{ Name = "Redis";     Cmd = { docker exec mweb-redis redis-cli ping 2>$null } },
    @{ Name = "RabbitMQ";  Cmd = { docker exec mweb-rabbitmq rabbitmq-diagnostics -q ping 2>$null } }
)
foreach ($c in $checks) {
    $ok = $false
    for ($i = 1; $i -le 40; $i++) {
        & $c.Cmd | Out-Null
        if ($LASTEXITCODE -eq 0) { $ok = $true; break }
        Start-Sleep -Seconds 2
    }
    if ($ok) { Write-Host "   $($c.Name) listo" -ForegroundColor Green }
    else { Write-Host "   $($c.Name) NO respondio a tiempo" -ForegroundColor Red; exit 1 }
}
Start-Sleep -Seconds 3

Write-Host "4/5 Iniciando los 6 servicios..." -ForegroundColor Cyan
$logDir = Join-Path $root "logs"

$template = @'
$Host.UI.RawUI.WindowTitle = '__NAME__'
$env:NO_COLOR = '1'
Set-Location '__DIR__'
$fs = New-Object System.IO.FileStream('__LOG__', [System.IO.FileMode]::Append, [System.IO.FileAccess]::Write, [System.IO.FileShare]::ReadWrite)
$sw = New-Object System.IO.StreamWriter($fs, (New-Object System.Text.UTF8Encoding($false)))
$sw.AutoFlush = $true
npm run start:dev 2>&1 | ForEach-Object { $line = "$_"; Write-Host $line; try { $sw.WriteLine($line) } catch {} }
'@

$services = @("identity", "catalog", "enrollments", "assessments", "payments", "certificates")
foreach ($s in $services) {
    $dir = Join-Path $root "services\$s"
    $log = Join-Path $logDir "$s.log"
    $script = $template.Replace('__NAME__', $s).Replace('__DIR__', $dir).Replace('__LOG__', $log)
    $encoded = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($script))
    Start-Process powershell -ArgumentList '-NoExit', '-EncodedCommand', $encoded
    Write-Host "   $s iniciado" -ForegroundColor Green
    Start-Sleep -Milliseconds 800
}

Write-Host "5/5 Iniciando el frontend..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList @(
    "-NoExit", "-Command",
    "`$Host.UI.RawUI.WindowTitle = 'frontend'; Set-Location '$root\frontend'; npm run dev"
)

Write-Host ""
Write-Host "Listo. Espera unos 30 segundos y abre:" -ForegroundColor Green
Write-Host "  Aplicacion  http://localhost:5173"
Write-Host "  Grafana     http://localhost:3000  (admin / admin)"
Write-Host "  Prometheus  http://localhost:9090"