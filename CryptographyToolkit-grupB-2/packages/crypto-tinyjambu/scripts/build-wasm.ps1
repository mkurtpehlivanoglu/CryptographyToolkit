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

function Build-TinyJambuWasm(
  [string]$bridgeFile,
  [string]$variantSubdir,
  [string]$exportName,
  [string]$outputBase
) {
  $bridge = Join-Path $pkg "c\$bridgeFile"
  $refDir = Join-Path $root "tinyjambu\Implementations\crypto_aead\$variantSubdir\ref"

  & $emccCmd `
    "$bridge" `
    (Join-Path $refDir "encrypt.c") `
    -I"$refDir" `
    -I(Join-Path $pkg "c") `
    -O3 `
    -s MODULARIZE=1 `
    -s EXPORT_ES6=1 `
    -s ALLOW_MEMORY_GROWTH=1 `
    -s EXPORTED_RUNTIME_METHODS="['cwrap','HEAPU8']" `
    -s EXPORTED_FUNCTIONS="['_$exportName','_malloc','_free']" `
    -o (Join-Path $outDir "$outputBase.js")

  if ($LASTEXITCODE -ne 0) {
    throw "TinyJAMBU WASM build basarisiz: $outputBase (exit code $LASTEXITCODE)."
  }
}

Build-TinyJambuWasm -bridgeFile "tinyjambu128_bridge.c" -variantSubdir "tinyjambu128v2" -exportName "tinyjambu128_aead_encrypt" -outputBase "tinyjambu128_wasm"
Build-TinyJambuWasm -bridgeFile "tinyjambu192_bridge.c" -variantSubdir "tinyjambu192v2" -exportName "tinyjambu192_aead_encrypt" -outputBase "tinyjambu192_wasm"
Build-TinyJambuWasm -bridgeFile "tinyjambu256_bridge.c" -variantSubdir "tinyjambu256v2" -exportName "tinyjambu256_aead_encrypt" -outputBase "tinyjambu256_wasm"

Write-Host "TinyJAMBU (128/192/256) WASM build tamamlandi: $outDir"
