<#
Script para probar webhook de KPIs en n8n (producción).
Uso:
    .\test_kpis.ps1 -Country "EEUU" -City "Miami" -DateFrom "2023-01-01" -DateTo "2025-12-31" -Granularity "month" -LimitTop 5
Si no pasas parámetros, se usarán los valores por defecto.
#>

param(
    [string]$Country = "Peru",
    [string]$City = "Lima",
    [string]$DateFrom = "2023-01-01",
    [string]$DateTo = "2025-12-31",
    [string]$Granularity = "month",
    [int]$LimitTop = 5
)

# URL del webhook en producción
$Url = "http://localhost:5678/webhook/etl-ibmi-kpis"

# Construcción del body en JSON
$body = @{
    country            = $Country
    city               = $City
    date_from          = $DateFrom
    date_to            = $DateTo
    series_granularity = $Granularity
    limit_top          = $LimitTop
} | ConvertTo-Json

Write-Host "============================================"
Write-Host "POST $Url"
Write-Host "Body ="
Write-Host $body
Write-Host "============================================"

# Envío de la petición
$response = Invoke-RestMethod -Method POST -Uri $Url -ContentType "application/json" -Body $body

Write-Host "Respuesta:"
$response | ConvertTo-Json -Depth 5
