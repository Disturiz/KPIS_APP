@echo off
REM ==== Dispara el webhook de KPIs (producción) usando archivo JSON temporal ====

set "URL=http://localhost:5678/webhook/etl-ibmi-kpis"

REM --- Parámetros (puedes pasarlos como argumentos) ---
set "COUNTRY=%~1"
if "%COUNTRY%"=="" set "COUNTRY=EEUU"

set "CITY=%~2"
if "%CITY%"=="" set "CITY=Miami"

set "DATE_FROM=2023-01-01"
set "DATE_TO=2025-12-31"
set "GRANULARITY=month"
set "LIMIT_TOP=5"

REM --- Crear payload JSON temporal (en el mismo directorio del BAT) ---
set "PAYLOAD_FILE=%~dp0payload_kpis.json"
> "%PAYLOAD_FILE%" (
  echo { 
  echo   "country": "%COUNTRY%",
  echo   "city": "%CITY%",
  echo   "date_from": "%DATE_FROM%",
  echo   "date_to": "%DATE_TO%",
  echo   "series_granularity": "%GRANULARITY%",
  echo   "limit_top": %LIMIT_TOP%
  echo }
)

echo ============================================
echo POST %URL%
echo Body file: %PAYLOAD_FILE%
echo ============================================

REM --- Si usas API key, descomenta la línea con -H "x-api-key: TU_CLAVE" ---
curl.exe -s -X POST "%URL%" ^
  -H "Content-Type: application/json" ^
  --data-binary "@%PAYLOAD_FILE%"

echo.
pause

