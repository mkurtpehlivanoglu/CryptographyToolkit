$ErrorActionPreference = "Stop"

$root = Resolve-Path "$PSScriptRoot\..\..\.."
$pkg = Resolve-Path "$PSScriptRoot\.."
$outDir = Join-Path $root "apps\web\public"

if (-not (Get-Command emcc -ErrorAction SilentlyContinue)) {
  Write-Error "emcc bulunamadi. Emscripten kurup tekrar deneyin."
}

if (-not (Test-Path $outDir)) {
  New-Item -ItemType Directory -Path $outDir | Out-Null
}

$bridge = Join-Path $pkg "c\tiger_bridge.c"
$tigerDir = $pkg

emcc `
  "$bridge" `
  (Join-Path $tigerDir "tiger.c") `
  (Join-Path $tigerDir "sboxes.c") `
  -I"$tigerDir" `
  -D__i386__ `
  -O3 `
  -s MODULARIZE=1 `
  -s EXPORT_ES6=1 `
  -s ALLOW_MEMORY_GROWTH=1 `
  -s EXPORTED_RUNTIME_METHODS="['cwrap','HEAPU8']" `
  -s EXPORTED_FUNCTIONS="['_tiger_hash_wasm','_malloc','_free']" `
  -o (Join-Path $outDir "tiger_wasm.js")

if ($LASTEXITCODE -ne 0) {
  throw "WASM build basarisiz oldu (exit code $LASTEXITCODE)."
}

Write-Host "WASM build tamamlandi: $outDir"
