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

$cFile = Join-Path $pkg "c\trivium.c"

& $emccCmd `
  "$cFile" `
  -O3 `
  -s MODULARIZE=1 `
  -s EXPORT_ES6=1 `
  -s ALLOW_MEMORY_GROWTH=1 `
  -s EXPORTED_RUNTIME_METHODS="['cwrap','HEAPU8']" `
  -s EXPORTED_FUNCTIONS="['_trivium_encrypt','_malloc','_free']" `
  -o (Join-Path $outDir "trivium_wasm.js")

if ($LASTEXITCODE -ne 0) {
  throw "Trivium WASM build basarisiz (exit code $LASTEXITCODE)."
}

Write-Host "Trivium WASM build tamamlandi: $outDir"
