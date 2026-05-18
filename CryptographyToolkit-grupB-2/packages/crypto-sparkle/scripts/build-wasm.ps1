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

function Build-Schwaemm(
  [string]$variantDir,
  [string]$bridgeFile,
  [string]$exportName,
  [string]$outputBase
) {
  $ref = Join-Path $root "sparkle\Implementations\crypto_aead\$variantDir\ref"
  $bridge = Join-Path $pkg "c\$bridgeFile"
  & $emccCmd `
    "$bridge" `
    (Join-Path $ref "encrypt.c") `
    (Join-Path $ref "sparkle_ref.c") `
    -I"$ref" `
    -I"$includePkgC" `
    -O3 `
    -s MODULARIZE=1 `
    -s EXPORT_ES6=1 `
    -s ALLOW_MEMORY_GROWTH=1 `
    -s EXPORTED_RUNTIME_METHODS="['cwrap','HEAPU8']" `
    -s EXPORTED_FUNCTIONS="['_$exportName','_malloc','_free']" `
    -o (Join-Path $outDir "$outputBase.js")
  if ($LASTEXITCODE -ne 0) {
    throw "SCHWAEMM WASM build failed: $outputBase (exit $LASTEXITCODE)"
  }
}

Build-Schwaemm -variantDir "schwaemm128128v2" -bridgeFile "schwaemm128128_bridge.c" -exportName "schwaemm128128_aead_encrypt" -outputBase "schwaemm128128_wasm"
Build-Schwaemm -variantDir "schwaemm192192v2" -bridgeFile "schwaemm192192_bridge.c" -exportName "schwaemm192192_aead_encrypt" -outputBase "schwaemm192192_wasm"
Build-Schwaemm -variantDir "schwaemm256128v2" -bridgeFile "schwaemm256128_bridge.c" -exportName "schwaemm256128_aead_encrypt" -outputBase "schwaemm256128_wasm"
Build-Schwaemm -variantDir "schwaemm256256v2" -bridgeFile "schwaemm256256_bridge.c" -exportName "schwaemm256256_aead_encrypt" -outputBase "schwaemm256256_wasm"

function Build-Esch(
  [string]$variantDir,
  [string]$bridgeFile,
  [string]$exportName,
  [string]$outputBase
) {
  $ref = Join-Path $root "sparkle\Implementations\crypto_hash\$variantDir\ref"
  $bridge = Join-Path $pkg "c\$bridgeFile"
  & $emccCmd `
    "$bridge" `
    (Join-Path $ref "hash.c") `
    (Join-Path $ref "sparkle_ref.c") `
    -I"$ref" `
    -I"$includePkgC" `
    -O3 `
    -s MODULARIZE=1 `
    -s EXPORT_ES6=1 `
    -s ALLOW_MEMORY_GROWTH=1 `
    -s EXPORTED_RUNTIME_METHODS="['cwrap','HEAPU8']" `
    -s EXPORTED_FUNCTIONS="['_$exportName','_malloc','_free']" `
    -o (Join-Path $outDir "$outputBase.js")
  if ($LASTEXITCODE -ne 0) {
    throw "ESCH WASM build failed: $outputBase (exit $LASTEXITCODE)"
  }
}

Build-Esch -variantDir "esch256v2" -bridgeFile "esch256_hash_bridge.c" -exportName "esch256_crypto_hash" -outputBase "esch256_hash_wasm"
Build-Esch -variantDir "esch384v2" -bridgeFile "esch384_hash_bridge.c" -exportName "esch384_crypto_hash" -outputBase "esch384_hash_wasm"

Write-Host "SCHWAEMM (4) + ESCH hash (256/384) WASM build tamamlandi: $outDir"
