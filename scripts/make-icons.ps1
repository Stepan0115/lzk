# Генерация PNG-иконок для PWA в стиле DESIGN.md: холодный серо-стальной градиент + вордмарк lzk.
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

function New-Icon([int]$size, [string]$fileName, [bool]$rounded, [double]$textScale = 0.36) {
  $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

  $rect = New-Object System.Drawing.RectangleF(0, 0, $size, $size)
  if ($rounded) {
    $g.Clear([System.Drawing.Color]::Transparent)
    $radius = [float]($size * 0.225)
    $clip = New-RoundedPath 0 0 $size $size $radius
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
  $glowPath.AddEllipse([float]($size * 0.30), [float](-$size * 0.42), [float]($size * 1.15), [float]($size * 1.05))
  $glowBrush = New-Object System.Drawing.Drawing2D.PathGradientBrush($glowPath)
  $glowBrush.CenterColor = [System.Drawing.Color]::FromArgb(120, 255, 255, 255)
  $glowBrush.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 255, 255, 255))
  $g.FillPath($glowBrush, $glowPath)

  # нижняя холодная тень
  $shadeRect = New-Object System.Drawing.RectangleF(0, [float]($size * 0.55), $size, [float]($size * 0.45))
  $shadeBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($shadeRect, [System.Drawing.Color]::FromArgb(0, 72, 82, 96), [System.Drawing.Color]::FromArgb(90, 72, 82, 96), [float]90)
  $g.FillRectangle($shadeBrush, $shadeRect)

  # светлая кромка по краю
  if ($rounded) {
    $inset = [float]($size * 0.008)
    $edge = New-RoundedPath $inset $inset ($size - 2 * $inset) ($size - 2 * $inset) ([float]($size * 0.225 - $inset))
    $edgePen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(95, 255, 255, 255), [float][Math]::Max(1, $size * 0.008))
    $g.DrawPath($edgePen, $edge)
  }

  # вордмарк lzk: Inter Tight Heavy в системе может отсутствовать — берём лучший доступный гротеск
  $family = 'Segoe UI'
  $installed = (New-Object System.Drawing.Text.InstalledFontCollection).Families | ForEach-Object { $_.Name }
  foreach ($candidate in @('Inter Tight', 'Inter', 'Segoe UI', 'Arial')) {
    if ($installed -contains $candidate) { $family = $candidate; break }
  }

  $fontSize = [float]($size * $textScale)
  $style = [System.Drawing.FontStyle]::Bold
  $font = New-Object System.Drawing.Font($family, $fontSize, $style, [System.Drawing.GraphicsUnit]::Pixel)
  $format = [System.Drawing.StringFormat]::GenericTypographic
  $text = 'lzk'
  # небольшой отрицательный трекинг -0.045em вручную
  $tracking = [float](-0.045 * $fontSize)
  $widths = @()
  foreach ($ch in $text.ToCharArray()) {
    $widths += $g.MeasureString([string]$ch, $font, 10000, $format).Width
  }
  $totalWidth = ($widths | Measure-Object -Sum).Sum + $tracking * ($text.Length - 1)
  $capsHeight = $g.MeasureString('l', $font, 10000, $format).Height
  $metrics = $font.FontFamily.GetCellAscent($style) + $font.FontFamily.GetCellDescent($style)
  $ascent = $font.FontFamily.GetCellAscent($style) / $metrics * $font.GetHeight($g)
  $x = [float](($size - $totalWidth) / 2)
  $y = [float](($size / 2) - $ascent + ($capsHeight * 0.52))
  $textBrush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml('#1B2027'))

  for ($i = 0; $i -lt $text.Length; $i++) {
    $ch = [string]$text[$i]
    $g.DrawString($ch, $font, $textBrush, $x, $y, $format)
    $x += $widths[$i] + $tracking
  }

  $g.ResetClip()
  $target = Join-Path $out $fileName
  $bmp.Save($target, [System.Drawing.Imaging.ImageFormat]::Png)

  $g.Dispose(); $bmp.Dispose(); $font.Dispose(); $textBrush.Dispose(); $bgBrush.Dispose()
}

New-Icon 192 'icon-192.png' $true 0.36
New-Icon 512 'icon-512.png' $true 0.36
New-Icon 512 'icon-maskable-512.png' $false 0.33
New-Icon 180 'apple-touch-icon.png' $false 0.36
New-Icon 32 'favicon-32.png' $false 0.38

Write-Host 'Icons written to' (Resolve-Path $out)
