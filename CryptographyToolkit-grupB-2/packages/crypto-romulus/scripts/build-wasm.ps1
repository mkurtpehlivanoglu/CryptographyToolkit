$ErrorActionPreference = "Stop"

$root = Resolve-Path "$PSScriptRoot\..\..\.."
$pkg = Resolve-Path "$PSScriptRoot\.."
$outDir = Join-Path $root "apps\web\public"

$emccCmd = $null
$cmd = Get-Command emcc -ErrorAction SilentlyContinue
if ($cmd) {
  $emccCmd = $cmd.Source
}
if (-not $emccCmd -and $env:EMSDK) {
  $cand = Join-Path $env:EMSDK "upstream\emscripten\emcc.bat"
  if (Test-Path $cand) { $emccCmd = $cand }
}
if (-not $emccCmd) {
  $cand = "C:\emsdk\upstream\emscripten\emcc.bat"
  if (Test-Path $cand) { $emccCmd = $cand }
}
if (-not $emccCmd) {
  Write-Error "emcc bulunamadi. EMSDK kurup PATH'e ekleyin veya C:\emsdk\upstream\emscripten\emcc.bat kullanin."
}

if (-not (Test-Path $outDir)) {
  New-Item -ItemType Directory -Path $outDir | Out-Null
}

$includePkgC = Join-Path $pkg "c"

function Build-RomulusN {
  $ref = Join-Path $root "romulus\Implementations\crypto_aead\romulusn\ref"
  $bridge = Join-Path $pkg "c\romulusn_bridge.c"
  & $emccCmd `
    "$bridge" `
    (Join-Path $ref "encrypt.c") `
    (Join-Path $ref "romulus_n_reference.c") `
    (Join-Path $ref "skinny_reference.c") `
    -I"$ref" `
    -I"$includePkgC" `
    -O3 `
    -s MODULARIZE=1 `
    -s EXPORT_ES6=1 `
    -s ALLOW_MEMORY_GROWTH=1 `
    -s EXPORTED_RUNTIME_METHODS="['cwrap','HEAPU8']" `
    -s EXPORTED_FUNCTIONS="['_romulusn_aead_encrypt','_malloc','_free']" `
    -o (Join-Path $outDir "romulusn_wasm.js")
  if ($LASTEXITCODE -ne 0) { throw "Romulus-N WASM build failed: $LASTEXITCODE" }
}

function Build-RomulusT {
  $ref = Join-Path $root "romulus\Implementations\crypto_aead\romulust\ref"
  $bridge = Join-Path $pkg "c\romulust_bridge.c"
  & $emccCmd `
    "$bridge" `
    (Join-Path $ref "encrypt.c") `
    (Join-Path $ref "romulus_t_reference.c") `
    (Join-Path $ref "skinny_reference.c") `
    (Join-Path $ref "hash.c") `
    -I"$ref" `
    -I"$includePkgC" `
    -O3 `
    -s MODULARIZE=1 `
    -s EXPORT_ES6=1 `
    -s ALLOW_MEMORY_GROWTH=1 `
    -s EXPORTED_RUNTIME_METHODS="['cwrap','HEAPU8']" `
    -s EXPORTED_FUNCTIONS="['_romulust_aead_encrypt','_malloc','_free']" `
    -o (Join-Path $outDir "romulust_wasm.js")
  if ($LASTEXITCODE -ne 0) { throw "Romulus-T WASM build failed: $LASTEXITCODE" }
}

function Build-RomulusM {
  $ref = Join-Path $root "romulus\Implementations\crypto_aead\romulusm\ref"
  $bridge = Join-Path $pkg "c\romulusm_bridge.c"
  & $emccCmd `
    "$bridge" `
    (Join-Path $ref "encrypt.c") `
    (Join-Path $ref "romulus_m_reference.c") `
    (Join-Path $ref "skinny_reference.c") `
    -I"$ref" `
    -I"$includePkgC" `
    -O3 `
    -s MODULARIZE=1 `
    -s EXPORT_ES6=1 `
    -s ALLOW_MEMORY_GROWTH=1 `
    -s EXPORTED_RUNTIME_METHODS="['cwrap','HEAPU8']" `
    -s EXPORTED_FUNCTIONS="['_romulusm_aead_encrypt','_malloc','_free']" `
    -o (Join-Path $outDir "romulusm_wasm.js")
  if ($LASTEXITCODE -ne 0) { throw "Romulus-M WASM build failed: $LASTEXITCODE" }
}

Build-RomulusN
Build-RomulusT
Build-RomulusM

Write-Host "Romulus (N/T/M) WASM build tamamlandi: $outDir"
