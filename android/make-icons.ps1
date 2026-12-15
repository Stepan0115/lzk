# Генерация иконок Android из public/icons/icon-512.png (вордмарк Step11kk Weather).
# Запуск из корня проекта:  powershell -ExecutionPolicy Bypass -File android/make-icons.ps1
Add-Type -AssemblyName System.Drawing

$ErrorActionPreference = 'Stop'
$res = Join-Path $PSScriptRoot 'app\src\main\res'
$source = Join-Path $PSScriptRoot '..\public\icons\icon-512.png'
if (-not (Test-Path $source)) { throw "Не найдена исходная иконка: $source" }

$src = [System.Drawing.Image]::FromFile((Resolve-Path $source))

function New-ScaledBitmap([int]$Canvas, [System.Drawing.Rectangle]$Target) {
  $bmp = New-Object System.Drawing.Bitmap($Canvas, $Canvas, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.Clear([System.Drawing.Color]::Transparent)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
  $attrs = New-Object System.Drawing.Imaging.ImageAttributes
  $attrs.SetWrapMode([System.Drawing.Drawing2D.WrapMode]::TileFlipXY)
  $g.DrawImage($src, $Target, 0, 0, $src.Width, $src.Height, [System.Drawing.GraphicsUnit]::Pixel, $attrs)
  $g.Dispose()
  return $bmp
}

# 1) Обычные mipmap-иконки для лаунчеров
$densities = @(
  @{ Name = 'mdpi'; Size = 48 },
  @{ Name = 'hdpi'; Size = 72 },
  @{ Name = 'xhdpi'; Size = 96 },
  @{ Name = 'xxhdpi'; Size = 144 },
  @{ Name = 'xxxhdpi'; Size = 192 }
)

foreach ($d in $densities) {
  $dir = Join-Path $res ("mipmap-" + $d.Name)
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  $size = [int]$d.Size
  $bmp = New-ScaledBitmap $size (New-Object System.Drawing.Rectangle(0, 0, $size, $size))
  $bmp.Save((Join-Path $dir 'ic_launcher.png'), [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Save((Join-Path $dir 'ic_launcher_round.png'), [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

# 2) Передний слой адаптивной иконки: 432x432 (108dp @ xxxhdpi), сам значок 288x288 внутри безопасной зоны 72dp
$fgDir = Join-Path $res 'drawable-xxxhdpi'
New-Item -ItemType Directory -Force -Path $fgDir | Out-Null
$fg = New-ScaledBitmap 432 (New-Object System.Drawing.Rectangle(72, 72, 288, 288))
$fg.Save((Join-Path $fgDir 'ic_launcher_foreground.png'), [System.Drawing.Imaging.ImageFormat]::Png)
$fg.Dispose()

$src.Dispose()
Write-Host 'Android icons written to' (Resolve-Path $res)
