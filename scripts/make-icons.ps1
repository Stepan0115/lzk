# Генерация PNG-иконок для PWA в стиле DESIGN.md:
# холодный серо-стальной градиент + двухстрочный вордмарк «Step11kk / WEATHER».
# Запуск из корня проекта:  powershell -ExecutionPolicy Bypass -File scripts/make-icons.ps1
Add-Type -AssemblyName System.Drawing

$ErrorActionPreference = 'Stop'
$out = Join-Path $PSScriptRoot '..\public\icons'
New-Item -ItemType Directory -Force -Path $out | Out-Null

function New-RoundedPath([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $r * 2
  $path.AddArc($x, $y, $d, $d, 180, 90)
  $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $path.CloseFigure()
  return $path
}

function Get-LogoFamily {
  # Inter Tight Heavy в системе может отсутствовать — берём лучший доступный гротеск
  $installed = (New-Object System.Drawing.Text.InstalledFontCollection).Families | ForEach-Object { $_.Name }
  foreach ($candidate in @('Inter Tight', 'Inter', 'Segoe UI', 'Arial')) {
    if ($installed -contains $candidate) { return $candidate }
  }
  return 'Arial'
}

# Рисует строку по центру (CenterX, CenterY — середина высоты заглавных букв) с ручным трекингом
function Draw-CenteredLine {
  param(
    [System.Drawing.Graphics]$Graphics,
    [string]$Text,
    [string]$Family,
    [float]$FontSize,
    [System.Drawing.FontStyle]$Style,
    [float]$TrackingEm,
    [float]$CenterX,
    [float]$CenterY,
    [System.Drawing.Brush]$Brush
  )

  $font = New-Object System.Drawing.Font($Family, $FontSize, $Style, [System.Drawing.GraphicsUnit]::Pixel)
  $format = [System.Drawing.StringFormat]::GenericTypographic
  $tracking = [float]($TrackingEm * $FontSize)

  $widths = @()
  foreach ($ch in $Text.ToCharArray()) {
    $widths += $Graphics.MeasureString([string]$ch, $font, 10000, $format).Width
  }
  $totalWidth = ($widths | Measure-Object -Sum).Sum + $tracking * ($Text.Length - 1)

  $emHeight = [float]$font.FontFamily.GetEmHeight($Style)
  $ascent = [float]($font.FontFamily.GetCellAscent($Style) / $emHeight * $FontSize)
  $capHeight = [float](0.72 * $FontSize)
  $baseline = [float]($CenterY + $capHeight / 2)
  $x = [float]($CenterX - $totalWidth / 2)
  $y = [float]($baseline - $ascent)

  for ($i = 0; $i -lt $Text.Length; $i++) {
    $ch = [string]$Text[$i]
    $Graphics.DrawString($ch, $font, $Brush, $x, $y, $format)
    $x += $widths[$i] + $tracking
  }

  $font.Dispose()
}

function New-Icon {
  param(
    [int]$Size,
    [string]$FileName,
    [bool]$Rounded,
    [double]$TextScale = 1.0,
    [string]$Monogram = ''
  )

  $bmp = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

  $rect = New-Object System.Drawing.RectangleF(0, 0, $Size, $Size)
  if ($Rounded) {
    $g.Clear([System.Drawing.Color]::Transparent)
    $radius = [float]($Size * 0.225)
    $clip = New-RoundedPath 0 0 $Size $Size $radius
    $g.SetClip($clip)
  }

  # фон: вертикальный градиент #CDD2D9 -> #AEB5BF -> #8E97A3
  $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, [System.Drawing.ColorTranslator]::FromHtml('#CDD2D9'), [System.Drawing.ColorTranslator]::FromHtml('#8E97A3'), [float]90)
  $blend = New-Object System.Drawing.Drawing2D.ColorBlend
  $blend.Colors = @(
    [System.Drawing.ColorTranslator]::FromHtml('#CDD2D9'),
    [System.Drawing.ColorTranslator]::FromHtml('#AEB5BF'),
    [System.Drawing.ColorTranslator]::FromHtml('#8E97A3')
  )
  $blend.Positions = @([float]0, [float]0.48, [float]1)
  $bgBrush.InterpolationColors = $blend
  $g.FillRectangle($bgBrush, $rect)

  # мягкий белый блик сверху справа (как в многослойном фоне)
  $glowPath = New-Object System.Drawing.Drawing2D.GraphicsPath
  $glowPath.AddEllipse([float]($Size * 0.30), [float](-$Size * 0.42), [float]($Size * 1.15), [float]($Size * 1.05))
  $glowBrush = New-Object System.Drawing.Drawing2D.PathGradientBrush($glowPath)
  $glowBrush.CenterColor = [System.Drawing.Color]::FromArgb(120, 255, 255, 255)
  $glowBrush.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 255, 255, 255))
  $g.FillPath($glowBrush, $glowPath)

  # нижняя холодная тень
  $shadeRect = New-Object System.Drawing.RectangleF(0, [float]($Size * 0.55), $Size, [float]($Size * 0.45))
  $shadeBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($shadeRect, [System.Drawing.Color]::FromArgb(0, 72, 82, 96), [System.Drawing.Color]::FromArgb(90, 72, 82, 96), [float]90)
  $g.FillRectangle($shadeBrush, $shadeRect)

  # светлая кромка по краю
  if ($Rounded) {
    $inset = [float]($Size * 0.008)
    $edge = New-RoundedPath $inset $inset ($Size - 2 * $inset) ($Size - 2 * $inset) ([float]($Size * 0.225 - $inset))
    $edgePen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(95, 255, 255, 255), [float][Math]::Max(1, $Size * 0.008))
    $g.DrawPath($edgePen, $edge)
  }

  $family = Get-LogoFamily

  if ($Monogram) {
    # маленький favicon: монограмма SW
    $brush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml('#1B2027'))
    Draw-CenteredLine -Graphics $g -Text $Monogram -Family $family -FontSize ([float]($Size * 0.45)) -Style ([System.Drawing.FontStyle]::Bold) -TrackingEm ([float]-0.03) -CenterX ([float]($Size / 2)) -CenterY ([float]($Size * 0.5)) -Brush $brush
    $brush.Dispose()
  } else {
    # вордмарк: «Step11kk» крупно + «WEATHER» мелкими заглавными с разрядкой
    $mainBrush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml('#1B2027'))
    $subBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(170, 27, 32, 39))

    $mainY = [float]($Size * (0.5 - 0.075 * $TextScale))
    $subY = [float]($Size * (0.5 + 0.125 * $TextScale))

    Draw-CenteredLine -Graphics $g -Text 'Step11kk' -Family $family -FontSize ([float]($Size * 0.19 * $TextScale)) -Style ([System.Drawing.FontStyle]::Bold) -TrackingEm ([float]-0.04) -CenterX ([float]($Size / 2)) -CenterY $mainY -Brush $mainBrush
    Draw-CenteredLine -Graphics $g -Text 'WEATHER' -Family $family -FontSize ([float]($Size * 0.082 * $TextScale)) -Style ([System.Drawing.FontStyle]::Bold) -TrackingEm ([float]0.16) -CenterX ([float]($Size / 2)) -CenterY $subY -Brush $subBrush

    $mainBrush.Dispose()
    $subBrush.Dispose()
  }

  $g.ResetClip()
  $target = Join-Path $out $FileName
  $bmp.Save($target, [System.Drawing.Imaging.ImageFormat]::Png)

  $g.Dispose(); $bmp.Dispose(); $bgBrush.Dispose(); $glowBrush.Dispose(); $glowPath.Dispose(); $shadeBrush.Dispose()
}

New-Icon -Size 192 -FileName 'icon-192.png' -Rounded $true -TextScale 1.0
New-Icon -Size 512 -FileName 'icon-512.png' -Rounded $true -TextScale 1.0
New-Icon -Size 512 -FileName 'icon-maskable-512.png' -Rounded $false -TextScale 0.78
New-Icon -Size 180 -FileName 'apple-touch-icon.png' -Rounded $false -TextScale 1.0
New-Icon -Size 32 -FileName 'favicon-32.png' -Rounded $false -Monogram 'SW'

Write-Host 'Icons written to' (Resolve-Path $out)
