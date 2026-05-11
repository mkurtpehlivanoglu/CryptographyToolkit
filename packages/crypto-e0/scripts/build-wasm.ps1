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
  Write-Error "emcc bulunamadi. EMSDK kurup PATH'e ekleyin."
}

if (-not (Test-Path $outDir)) {
  New-Item -ItemType Directory -Path $outDir | Out-Null
}

$cDir = Join-Path $pkg "c"
$sourceFiles = @(
  (Join-Path $cDir "e0_bridge.c"),
  (Join-Path $cDir "init.c"),
  (Join-Path $cDir "keystream.c"),
  (Join-Path $cDir "utils.c")
)

& $emccCmd `
  @sourceFiles `
  "-I$cDir" `
  -O3 `
  -s MODULARIZE=1 `
  -s EXPORT_ES6=1 `
  -s ALLOW_MEMORY_GROWTH=1 `
  -s EXPORTED_RUNTIME_METHODS="['cwrap','HEAPU8']" `
  -s EXPORTED_FUNCTIONS="['_e0_stream_encrypt','_malloc','_free']" `
  -o (Join-Path $outDir "e0_wasm.js")

if ($LASTEXITCODE -ne 0) {
  throw "E0 WASM build basarisiz (exit code $LASTEXITCODE)."
}

Write-Host "E0 WASM build tamamlandi: $outDir"
