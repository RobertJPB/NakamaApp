# Compila la web, la copia a Android y genera el APK de prueba (debug).
# Uso (desde cualquier carpeta):  powershell -ExecutionPolicy Bypass -File web\scripts\build-apk.ps1
# Resultado: Nakama-debug.apk en el Escritorio.
#
# Rutas de esta máquina (todo lo de Android está en D:). Se pueden cambiar con variables de entorno.

$ErrorActionPreference = 'Stop'

$AndroidRoot = if ($env:NAKAMA_ANDROID_ROOT) { $env:NAKAMA_ANDROID_ROOT } else { 'D:\Android' }
$WebDir      = Split-Path -Parent $PSScriptRoot
$AndroidDir  = Join-Path $WebDir 'android'
$ApkOut      = Join-Path $AndroidDir 'app\build\outputs\apk\debug\app-debug.apk'
$ApkDest     = Join-Path ([Environment]::GetFolderPath('Desktop')) 'Nakama-debug.apk'

# Java 21: el Java 25 de Android Studio no funciona con Gradle 8.14.3.
$env:JAVA_HOME        = Join-Path $AndroidRoot 'jdk-21'
$env:ANDROID_HOME     = Join-Path $AndroidRoot 'Sdk'
$env:GRADLE_USER_HOME = Join-Path $AndroidRoot '.gradle'
# Temporales en D: (C: va justo de espacio y Java falla al crear su socket interno).
$Tmp = Join-Path $AndroidRoot 'tmp'
New-Item -ItemType Directory -Force $Tmp | Out-Null
$env:TEMP = $Tmp; $env:TMP = $Tmp
$env:GRADLE_OPTS = "-Djdk.net.unixdomain.tmpdir=$Tmp -Djava.io.tmpdir=$Tmp"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"

foreach ($p in @($env:JAVA_HOME, $env:ANDROID_HOME)) {
    if (-not (Test-Path $p)) { throw "No existe $p. Revisa NAKAMA_ANDROID_ROOT." }
}

function Step($msg) { Write-Host "`n==> $msg" -ForegroundColor Cyan }
function Check($what) { if ($LASTEXITCODE -ne 0) { throw "$what falló (código $LASTEXITCODE)" } }

Step '1/3 Compilando la web (vite build)'
pnpm --dir $WebDir build; Check 'pnpm build'

Step '2/3 Copiando la web a Android (cap copy)'
Push-Location $WebDir
try { pnpm exec cap copy android; Check 'cap copy' } finally { Pop-Location }

Step '3/3 Compilando el APK (gradle assembleDebug)'
Push-Location $AndroidDir
try { .\gradlew.bat assembleDebug --no-daemon --console=plain; Check 'gradle assembleDebug' } finally { Pop-Location }

Copy-Item $ApkOut $ApkDest -Force
$mb = [math]::Round((Get-Item $ApkDest).Length / 1MB, 1)
Write-Host "`nListo: $ApkDest ($mb MB)" -ForegroundColor Green
