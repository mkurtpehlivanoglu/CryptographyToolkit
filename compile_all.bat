@echo off
setlocal

set ROOT_DIR=%~dp0
set ELEPHANT_160=%ROOT_DIR%elephant\Implementations\crypto_aead\elephant160v2\ref
set ELEPHANT_176=%ROOT_DIR%elephant\Implementations\crypto_aead\elephant176v2\ref
set ELEPHANT_200=%ROOT_DIR%elephant\Implementations\crypto_aead\elephant200v2\ref
set PB_128=%ROOT_DIR%photon-beetle\Implementations\crypto_aead\photonbeetleaead128rate128v1\ref
set PB_32=%ROOT_DIR%photon-beetle\Implementations\crypto_aead\photonbeetleaead128rate32v1\ref
set PB_HASH=%ROOT_DIR%photon-beetle\Implementations\crypto_hash\photonbeetlehash256rate32v1\ref
set DEST_DIR=%ROOT_DIR%backend\api

echo === COMPILING DLLs ===

:: Elephant 160
cd /d "%ELEPHANT_160%"
echo Compiling Elephant 160...
cl.exe /LD encrypt.c spongent.c /Fe:elephant160.dll /O2 /link /EXPORT:crypto_aead_encrypt /EXPORT:crypto_aead_decrypt
if exist elephant160.dll (
    copy /y elephant160.dll "%DEST_DIR%\"
) else (
    echo Error: Failed to compile elephant160.dll
)

:: Elephant 176
cd /d "%ELEPHANT_176%"
echo Compiling Elephant 176...
cl.exe /LD encrypt.c spongent.c /Fe:elephant176.dll /O2 /link /EXPORT:crypto_aead_encrypt /EXPORT:crypto_aead_decrypt
if exist elephant176.dll (
    copy /y elephant176.dll "%DEST_DIR%\"
) else (
    echo Error: Failed to compile elephant176.dll
)

:: Elephant 200
cd /d "%ELEPHANT_200%"
echo Compiling Elephant 200...
cl.exe /LD encrypt.c keccak.c /Fe:elephant200.dll /O2 /link /EXPORT:crypto_aead_encrypt /EXPORT:crypto_aead_decrypt
if exist elephant200.dll (
    copy /y elephant200.dll "%DEST_DIR%\"
) else (
    echo Error: Failed to compile elephant200.dll
)

:: Photon-Beetle 128
cd /d "%PB_128%"
echo Compiling Photon-Beetle 128...
cl.exe /LD encrypt.c photon.c /Fe:photonbeetle128.dll /O2 /link /EXPORT:crypto_aead_encrypt /EXPORT:crypto_aead_decrypt
if exist photonbeetle128.dll (
    copy /y photonbeetle128.dll "%DEST_DIR%\"
) else (
    echo Error: Failed to compile photonbeetle128.dll
)

:: Photon-Beetle 32
cd /d "%PB_32%"
echo Compiling Photon-Beetle 32...
cl.exe /LD encrypt.c photon.c /Fe:photonbeetle32.dll /O2 /link /EXPORT:crypto_aead_encrypt /EXPORT:crypto_aead_decrypt
if exist photonbeetle32.dll (
    copy /y photonbeetle32.dll "%DEST_DIR%\"
) else (
    echo Error: Failed to compile photonbeetle32.dll
)

:: Photon-Beetle Hash
cd /d "%PB_HASH%"
echo Compiling Photon-Beetle Hash...
cl.exe /LD hash.c photon.c /Fe:photonbeetlehash.dll /O2 /link /EXPORT:crypto_hash
if exist photonbeetlehash.dll (
    copy /y photonbeetlehash.dll "%DEST_DIR%\"
) else (
    echo Error: Failed to compile photonbeetlehash.dll
)

cd /d "%ROOT_DIR%"
echo === DONE ===
pause
