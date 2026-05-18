# emcc ile derleme
emcc `
    ../c/gost3411-2012.c `
    ../c/gost3411-2012-core.c `
    ../c/streebog_bridge.c `
    -o ../public/streebog_wasm.js `
    -s WASM=1 `
    -s EXPORTED_FUNCTIONS='["_streebog_hash", "_streebog_alloc", "_streebog_free", "_malloc", "_free"]' `
    -s EXPORTED_RUNTIME_METHODS='["Uint8ArrayContents", "getValue", "setValue"]' `
    -s MODULARIZE=1 `
    -s EXPORT_NAME='createStreebogModule' `
    -O3

# Çıktıları web uygulamasına kopyala (Opsiyonel ama önerilir)
Copy-Item "../public/streebog_wasm.wasm" "../../../apps/web/public/streebog_wasm.wasm"