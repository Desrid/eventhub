$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
if (!(Test-Path -LiteralPath '.env')) { Copy-Item -LiteralPath '.env.example' -Destination '.env' }
docker compose -f docker-compose.yml -f compose.product.yml up -d --build
if ($LASTEXITCODE -ne 0) { throw 'Docker Compose failed. Check Docker Engine and the build output.' }
Write-Host 'Web: http://localhost:3000 | Bitrix: http://localhost:8088/bitrix/admin/ | Mail: http://localhost:8025'
Write-Host 'Bitrix initialization may take several minutes. Watch: docker compose -f docker-compose.yml -f compose.product.yml logs -f bitrix'
