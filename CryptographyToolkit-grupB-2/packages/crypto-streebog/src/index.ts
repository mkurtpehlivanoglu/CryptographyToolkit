export class Streebog {
    private module: any;

    constructor(wasmModule: any) {
        this.module = wasmModule;
    }

    public hash(data: Uint8Array, bitSize: 256 | 512 = 256): Uint8Array {
        const outSize = bitSize / 8;
        
        // WASM belleğinde yer ayır
        const dataPtr = this.module._streebog_alloc(data.length);
        const outPtr = this.module._streebog_alloc(outSize);

        // Veriyi WASM belleğine kopyala
        this.module.HEAPU8.set(data, dataPtr);

        // C fonksiyonunu çağır
        this.module._streebog_hash(dataPtr, data.length, outPtr, bitSize);

        // Sonucu oku
        const result = new Uint8Array(this.module.HEAPU8.buffer, outPtr, outSize);
        const finalResult = new Uint8Array(result); // Kopyasını al

        // Belleği temizle
        this.module._streebog_free(dataPtr);
        this.module._streebog_free(outPtr);

        return finalResult;
    }
}