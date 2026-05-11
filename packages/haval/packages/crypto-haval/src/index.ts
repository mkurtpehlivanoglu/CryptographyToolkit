export const computeHaval = async (input: string, passes: number, hashLength: number): Promise<string> => {
    return new Promise((resolve, reject) => {
        const scriptName = 'haval_wasm';
        
        // Eğer modül zaten yüklendiyse direkt çalıştır
        if ((window as any).Module && (window as any).Module._haval_hash) {
            resolve(executeHash((window as any).Module, input, passes, hashLength));
            return;
        }

        // Yüklenmediyse HTML içine script tag'i ekleyip load et
        const script = document.createElement('script');
        script.src = `/${scriptName}.js`;
        script.onload = () => {
            setTimeout(() => {
                const Module = (window as any).Module;
                resolve(executeHash(Module, input, passes, hashLength));
            }, 100);
        };
        script.onerror = () => reject(new Error("HAVAL WASM modülü yüklenemedi."));
        document.body.appendChild(script);
    });
};

const executeHash = (Module: any, input: string, passes: number, hashLength: number): string => {
    // String'i belleğe tahsis et
    const inputPtr = Module.allocateUTF8(input);
    const outputLen = hashLength / 8; // Bit'i Byte'a çevir
    const outputPtr = Module._malloc(outputLen);

    // C++ Fonksiyonunu Çağır
    Module._haval_hash(inputPtr, outputPtr, passes, hashLength);

    // Bellekten sonucu oku ve HEX'e çevir
    const result = new Uint8Array(Module.HEAPU8.buffer, outputPtr, outputLen);
    const hex = Array.from(result).map(b => b.toString(16).padStart(2, '0')).join('');

    // Belleği temizle (Memory leak olmaması için önemli)
    Module._free(inputPtr);
    Module._free(outputPtr);

    return hex;
};