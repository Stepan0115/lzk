# Step11kk Weather для Android (APK)

Лёгкая полноэкранная обёртка (WebView) вокруг опубликованной PWA `https://stepan0115.github.io/lzk/`.
Внутри — один `MainActivity.java` без сторонних библиотек, поэтому APK весит ~0,2 МБ и собирается без Gradle и Android Studio.

## Что умеет

- Открывает сайт приложения во весь экран; всегда показывает актуальную опубликованную версию.
- Геолокация: системное разрешение Android запрашивается только после нажатия «Разрешить» в карточке приложения; после выдачи сайт получает координаты через `WebChromeClient.onGeolocationPermissionsShowPrompt`.
- Кнопка «Назад»: закрывает открытую шторку (отправляет `Escape`), затем шаг истории WebView, затем выходит из приложения.
- Тема: цвет статус-бара и навигационной панели следует светлой/тёмной теме сайта (отслеживается `data-theme` на `<html>`).
- Офлайн: если основной кадр не загрузился, показывается локальная страница `assets/offline.html` с кнопкой «Повторить»; при возвращении сети страница перезагружается сама (`ConnectivityManager.NetworkCallback`).
- Внешние ссылки (Telegram, Open-Meteo и т. п.) открываются в системном браузере.
- Камера, микрофон, файлы и SMS не запрашиваются; `usesCleartextTraffic="false"`, разрешён только HTTPS.

Ограничения WebView: браузерные системные уведомления (`new Notification`) в WebView не поддерживаются, поэтому ежедневная сводка показывается баннером при открытии приложения. Живого виджета на рабочем столе у обёртки нет.

## Требования для сборки (Windows)

- **JDK 17** (например, Temurin): `%LOCALAPPDATA%\Android\toolchain\jdk17` или переменная `STEP11KK_JDK`.
- **Android SDK** с пакетами `platforms;android-34`, `build-tools;34.0.0` (и `platform-tools` для `adb`): `%LOCALAPPDATA%\Android\Sdk` или переменные `ANDROID_HOME` / `ANDROID_SDK_ROOT`.

Быстрая установка через `sdkmanager` (cmdline-tools):

```powershell
sdkmanager --licenses
sdkmanager "platforms;android-34" "build-tools;34.0.0" "platform-tools"
```

## Сборка

Из корня проекта:

```powershell
npm run build:apk
# или
powershell -NoProfile -ExecutionPolicy Bypass -File android/build-apk.ps1
```

Этапы: `aapt2 compile/link` → `javac --release 11` → `d8` → упаковка `classes.dex` → `zipalign` → `apksigner`.
aapt2 не понимает пути с кириллицей, поэтому сборка идёт во временной папке `%LOCALAPPDATA%\Temp\opencode\step11kk-android-build`, а результат копируется в проект.

Результат:

- `release/Step11kk-Weather-1.1.apk` — для установки на телефон (в `release/` и `android/build/` в git не попадают);
- `public/download/Step11kk-Weather.apk` — копия для скачивания с сайта: после `npm run deploy` доступна по адресу `https://stepan0115.github.io/lzk/download/Step11kk-Weather.apk` и по кнопке «APK для Android» в настройках приложения.

Иконки Android генерируются из `public/icons/icon-512.png` скриптом `android/make-icons.ps1` (запускается автоматически, можно пропустить флагом `-SkipIcons`).

Версия задаётся в `AndroidManifest.xml` (`android:versionCode`, `android:versionName`) и параметрами скрипта `-VersionCode` / `-VersionName`.

## Ключ подписи

При первой сборке создаётся самоподписанный ключ `android/keystore/step11kk-weather.p12` и файл `android/keystore/keystore.properties` с паролем (папка в `.gitignore`). **Сохраните их**: без ключа обновление приложения с тем же package name потребует полной переустановки. APK подписывается по схемам v1/v2/v3 (`--v4-signing-enabled false`).

## Проверка APK без телефона

```powershell
$sdk = "$env:LOCALAPPDATA\Android\Sdk"
& "$sdk\build-tools\34.0.0\aapt2.exe" dump badging release\Step11kk-Weather-1.1.apk
& "$env:LOCALAPPDATA\Android\toolchain\jdk17\bin\java.exe" -jar "$sdk\build-tools\34.0.0\lib\apksigner.jar" verify --verbose --print-certs release\Step11kk-Weather-1.1.apk
```

На телефоне: скачать APK → открыть → разрешить «Установка неизвестных приложений» для браузера/файлового менеджера → «Установить». Package: `com.step11kk.weather`, Android 7.0+ (API 24), targetSdk 34.
