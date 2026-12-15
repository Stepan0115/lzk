# Сборка APK «Step11kk Weather» без Gradle и Android Studio:
# aapt2 -> javac -> d8 -> zipalign -> apksigner.
#
# Что нужно один раз поставить (JDK 17, Android SDK: platforms;android-34, build-tools;34.0.0):
#   см. android/README.md
#
# Запуск из корня проекта:
#   powershell -ExecutionPolicy Bypass -File android/build-apk.ps1
#
# Результат:
#   release/Step11kk-Weather-<версия>.apk   — готовый файл для установки на телефон
#   public/download/Step11kk-Weather.apk    — копия для скачивания с сайта приложения
param(
  [string]$VersionName = '1.1',
  [int]$VersionCode = 2,
  [switch]$SkipIcons
)

$ErrorActionPreference = 'Stop'
$androidDir = $PSScriptRoot
$projectRoot = Split-Path -Parent $androidDir
$appMain = Join-Path $androidDir 'app\src\main'

# aapt2 на Windows не умеет работать с путями, где есть кириллица или пробелы,
# поэтому сборка идёт во временной папке с ASCII-путём, а готовый APK копируется обратно.
$stage = Join-Path $env:LOCALAPPDATA 'Temp\opencode\step11kk-android-build'
if (Test-Path $stage) { Remove-Item -Recurse -Force $stage }
New-Item -ItemType Directory -Force -Path $stage | Out-Null

# Иконки генерируются в исходники проекта (System.Drawing дружит с любыми путями)
if (-not $SkipIcons) {
  & (Join-Path $androidDir 'make-icons.ps1')
}
Copy-Item $appMain (Join-Path $stage 'main') -Recurse -Force

$res = Join-Path $stage 'main\res'
$manifest = Join-Path $stage 'main\AndroidManifest.xml'
$assets = Join-Path $stage 'main\assets'
$javaSource = Join-Path $stage 'main\java\com\step11kk\weather\MainActivity.java'

# --- Инструменты -------------------------------------------------------------
$toolchain = Join-Path $env:LOCALAPPDATA 'Android\toolchain'
$jdk = if ($env:STEP11KK_JDK) { $env:STEP11KK_JDK } else { Join-Path $toolchain 'jdk17' }
$sdk = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } elseif ($env:ANDROID_SDK_ROOT) { $env:ANDROID_SDK_ROOT } else { Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
$buildTools = Join-Path $sdk 'build-tools\34.0.0'
$androidJar = Join-Path $sdk 'platforms\android-34\android.jar'

$java = Join-Path $jdk 'bin\java.exe'
$javac = Join-Path $jdk 'bin\javac.exe'
$keytool = Join-Path $jdk 'bin\keytool.exe'
$aapt2 = Join-Path $buildTools 'aapt2.exe'
$zipalign = Join-Path $buildTools 'zipalign.exe'
$d8Jar = Join-Path $buildTools 'lib\d8.jar'
$apksignerJar = Join-Path $buildTools 'lib\apksigner.jar'

foreach ($tool in @($java, $javac, $keytool, $aapt2, $zipalign, $d8Jar, $apksignerJar, $androidJar)) {
  if (-not (Test-Path $tool)) {
    throw "Не найден инструмент сборки: $tool`nУстановите JDK 17 и Android SDK (см. android/README.md) или задайте STEP11KK_JDK / ANDROID_HOME."
  }
}
$env:JAVA_HOME = $jdk

$build = Join-Path $stage 'build'
$genDir = Join-Path $build 'gen'
$classesDir = Join-Path $build 'classes'
$dexDir = Join-Path $build 'dex'
foreach ($dir in @($genDir, $classesDir, $dexDir)) {
  if (Test-Path $dir) { Remove-Item -Recurse -Force $dir }
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
}
$resZip = Join-Path $build 'res.zip'
$baseApk = Join-Path $build 'base.apk'
foreach ($f in @($resZip, $baseApk, (Join-Path $build 'unsigned.apk'), (Join-Path $build 'aligned.apk'))) {
  if (Test-Path $f) { Remove-Item -Force $f }
}

# --- 1. Ресурсы и манифест (aapt2) -------------------------------------------
Write-Host '[1/6] aapt2 compile + link…'
& $aapt2 compile --dir $res -o $resZip
if ($LASTEXITCODE -ne 0) { throw "aapt2 compile завершился с ошибкой ($LASTEXITCODE)" }

$aaptArgs = @(
  'link',
  '-o', $baseApk,
  '-I', $androidJar,
  '--manifest', $manifest,
  '-R', $resZip,
  '-A', $assets,
  '--java', $genDir,
  '--auto-add-overlay',
  '--version-code', "$VersionCode",
  '--version-name', $VersionName
)
& $aapt2 @aaptArgs
if ($LASTEXITCODE -ne 0) { throw "aapt2 link завершился с ошибкой ($LASTEXITCODE)" }

# --- 3. Компиляция Java ------------------------------------------------------
Write-Host '[2/6] javac…'
$sources = @(
  (Join-Path $genDir 'com\step11kk\weather\R.java'),
  $javaSource
)
& $javac -encoding UTF-8 -nowarn --release 11 -classpath $androidJar -d $classesDir @sources
if ($LASTEXITCODE -ne 0) { throw "javac завершился с ошибкой ($LASTEXITCODE)" }

# --- 4. DEX (d8) -------------------------------------------------------------
Write-Host '[3/6] d8…'
$classFiles = Get-ChildItem $classesDir -Recurse -Filter '*.class' | ForEach-Object { $_.FullName }
& $java -Xmx1024M -cp $d8Jar com.android.tools.r8.D8 --lib $androidJar --min-api 24 --output $dexDir @classFiles
if ($LASTEXITCODE -ne 0) { throw "d8 завершился с ошибкой ($LASTEXITCODE)" }

# --- 5. Упаковка APK: base.apk + classes.dex --------------------------------
Write-Host '[4/6] упаковка…'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$unsigned = Join-Path $build 'unsigned.apk'
Copy-Item $baseApk $unsigned -Force
$zip = [System.IO.Compression.ZipFile]::Open($unsigned, [System.IO.Compression.ZipArchiveMode]::Update)
try {
  [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
    $zip,
    (Join-Path $dexDir 'classes.dex'),
    'classes.dex',
    [System.IO.Compression.CompressionLevel]::NoCompression
  ) | Out-Null
} finally {
  $zip.Dispose()
}

$aligned = Join-Path $build 'aligned.apk'
& $zipalign -f -p 4 $unsigned $aligned
if ($LASTEXITCODE -ne 0) { throw "zipalign завершился с ошибкой ($LASTEXITCODE)" }

# --- 6. Ключ подписи и apksigner --------------------------------------------
Write-Host '[5/6] подпись…'
$keystoreDir = Join-Path $androidDir 'keystore'
New-Item -ItemType Directory -Force -Path $keystoreDir | Out-Null
$keystore = Join-Path $keystoreDir 'step11kk-weather.p12'
$propsFile = Join-Path $keystoreDir 'keystore.properties'
$alias = 'step11kk'

if (-not (Test-Path $keystore) -or -not (Test-Path $propsFile)) {
  $chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
  $storePass = -join ((1..24) | ForEach-Object { $chars[(Get-Random -Maximum $chars.Length)] })
  & $keytool -genkeypair -v `
    -keystore $keystore `
    -storetype PKCS12 `
    -alias $alias `
    -keyalg RSA `
    -keysize 2048 `
    -validity 10000 `
    -storepass $storePass `
    -keypass $storePass `
    -dname 'CN=Step11kk Weather, OU=Step11kk, O=Step11kk, C=RU'
  if ($LASTEXITCODE -ne 0) { throw "keytool завершился с ошибкой ($LASTEXITCODE)" }
  @(
    '# Ключ подписи APK Step11kk Weather. Храните этот файл и пароль в надёжном месте:',
    '# без него обновления приложения придётся подписывать заново (потребуется переустановка).',
    "storeFile=$keystore",
    "keyAlias=$alias",
    "storePassword=$storePass",
    "keyPassword=$storePass"
  ) | Set-Content -Path $propsFile -Encoding UTF8
  Write-Host '    Создан новый ключ подписи: android/keystore/'
}

$props = @{}
Get-Content $propsFile | Where-Object { $_ -match '^\s*[^#].*=' } | ForEach-Object {
  $pair = $_.Split('=', 2)
  $props[$pair[0].Trim()] = $pair[1].Trim()
}
$storePass = $props['storePassword']
$keyPass = if ($props.ContainsKey('keyPassword')) { $props['keyPassword'] } else { $storePass }
$alias = if ($props.ContainsKey('keyAlias')) { $props['keyAlias'] } else { $alias }

$releaseDir = Join-Path $projectRoot 'release'
New-Item -ItemType Directory -Force -Path $releaseDir | Out-Null
$outApk = Join-Path $releaseDir ("Step11kk-Weather-$VersionName.apk")
if (Test-Path $outApk) { Remove-Item -Force $outApk }

& $java -Xmx1024M -jar $apksignerJar sign `
  --ks $keystore `
  --ks-key-alias $alias `
  --ks-pass "pass:$storePass" `
  --key-pass "pass:$keyPass" `
  --v4-signing-enabled false `
  --out $outApk `
  $aligned
if ($LASTEXITCODE -ne 0) { throw "apksigner завершился с ошибкой ($LASTEXITCODE)" }

# --- Проверка и публикация на сайте -----------------------------------------
Write-Host '[6/6] проверка…'
& $java -jar $apksignerJar verify --print-certs $outApk
if ($LASTEXITCODE -ne 0) { throw "Подпись APK не прошла проверку ($LASTEXITCODE)" }

$downloadDir = Join-Path $projectRoot 'public\download'
New-Item -ItemType Directory -Force -Path $downloadDir | Out-Null
$downloadApk = Join-Path $downloadDir 'Step11kk-Weather.apk'
Copy-Item $outApk $downloadApk -Force

$sizeMb = [math]::Round((Get-Item $outApk).Length / 1MB, 2)
Write-Host ''
Write-Host "Готово: $outApk ($sizeMb МБ)"
Write-Host "Копия для сайта: $downloadApk"
Write-Host "После npm run deploy APK будет доступен по адресу: https://stepan0115.github.io/lzk/download/Step11kk-Weather.apk"
exit 0
