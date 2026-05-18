# Paket dizinine git
$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Definition
Set-Location "$scriptPath\.."

Write-Host "HAVAL WASM Derleniyor..." -ForegroundColor Cyan

emcc c/haval_bridge.cpp -o ../../apps/web/public/haval_wasm.js `
    -s EXPORTED_FUNCTIONS="['_haval_hash', '_malloc', '_free']" `
    -s EXTRA_EXPORTED_RUNTIME_METHODS="['allocateUTF8']" `
    -s WASM=1 `
    -O3

Write-Host "Derleme Tamamlandı!" -ForegroundColor Green