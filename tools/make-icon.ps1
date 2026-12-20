Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = 'Stop'

function New-FramePng([int]$size) {
    $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.Clear([System.Drawing.Color]::Transparent)

    $s = [single]$size

    # rounded background path
    function RoundRect([single]$x, [single]$y, [single]$w, [single]$h, [single]$r) {
        $p = New-Object System.Drawing.Drawing2D.GraphicsPath
        $d = $r * 2
        $p.AddArc($x, $y, $d, $d, 180, 90)
        $p.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
        $p.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
        $p.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
        $p.CloseFigure()
        return $p
    }

    $bgRect = New-Object System.Drawing.RectangleF(0, 0, $s, $s)
    $bgPath = RoundRect ($s * 0.02) ($s * 0.02) ($s * 0.96) ($s * 0.96) ($s * 0.22)
    $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($bgRect, [System.Drawing.Color]::FromArgb(255, 37, 99, 235), [System.Drawing.Color]::FromArgb(255, 13, 148, 136), 45.0)
    $g.FillPath($bgBrush, $bgPath)

    # subtle top highlight
    $hlBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(26, 255, 255, 255))
    $hlPath = RoundRect ($s * 0.10) ($s * 0.07) ($s * 0.80) ($s * 0.30) ($s * 0.14)
    $g.FillPath($hlBrush, $hlPath)

    # phone body
    $phX = $s * 0.30; $phY = $s * 0.12; $phW = $s * 0.40; $phH = $s * 0.76; $phR = $s * 0.085
    $phonePath = RoundRect $phX $phY $phW $phH $phR
    $whiteBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 255, 255))
    $g.FillPath($whiteBrush, $phonePath)

    # screen
    $scX = $s * 0.345; $scY = $s * 0.165; $scW = $s * 0.31; $scH = $s * 0.63; $scR = $s * 0.035
    $screenPath = RoundRect $scX $scY $scW $scH $scR
    $scrBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush([System.Drawing.RectangleF]::new($scX, $scY, $scW, $scH), [System.Drawing.Color]::FromArgb(255, 15, 23, 42), [System.Drawing.Color]::FromArgb(255, 30, 64, 175), 90.0)
    $g.FillPath($scrBrush, $screenPath)

    # cast icon inside screen: dot + arcs at bottom-left
    $cx = $scX + $scW * 0.24; $cy = $scY + $scH * 0.78
    $teal = [System.Drawing.Color]::FromArgb(255, 94, 234, 212)
    $penW = [single]($s * 0.040)
    if ($penW -lt 1.0) { $penW = 1.0 }
    $pen = New-Object System.Drawing.Pen($teal, $penW)
    $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $dotR = [single]($scW * 0.11)
    $tealBrush = New-Object System.Drawing.SolidBrush($teal)
    $g.FillEllipse($tealBrush, [single]($cx - $dotR), [single]($cy - $dotR), [single]($dotR * 2), [single]($dotR * 2))
    for ($i = 1; $i -le 2; $i++) {
        $rr = [single]($scW * (0.20 + 0.22 * $i))
        $g.DrawArc($pen, [single]($cx - $rr), [single]($cy - $rr), [single]($rr * 2), [single]($rr * 2), 270, 90)
    }

    # speaker line at top of phone
    $spkBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(200, 203, 213, 225))
    # (kept subtle; skip for very small sizes)

    $ms = New-Object System.IO.MemoryStream
    $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
    $bytes = $ms.ToArray()
    if ($size -eq 256) { [System.IO.File]::WriteAllBytes((Join-Path (Split-Path $PSScriptRoot -Parent) 'tools\icon-preview.png'), $bytes) }
    $g.Dispose(); $bmp.Dispose(); $ms.Dispose()
    return ,$bytes
}

$sizes = @(256, 128, 64, 48, 32, 24, 16)
$frames = @()
foreach ($sz in $sizes) {
    $frames += ,@($sz, (New-FramePng $sz))
}

$outPath = Join-Path (Split-Path $PSScriptRoot -Parent) 'launcher\app.ico'
$fs = [System.IO.File]::Create($outPath)
$bw = New-Object System.IO.BinaryWriter($fs)
$bw.Write([uint16]0)
$bw.Write([uint16]1)
$bw.Write([uint16]$frames.Count)
$offset = 6 + 16 * $frames.Count
foreach ($fr in $frames) {
    $sz = [int]$fr[0]; $data = [byte[]]$fr[1]
    $wByte = if ($sz -ge 256) { 0 } else { $sz }
    $bw.Write([byte]$wByte)
    $bw.Write([byte]$wByte)
    $bw.Write([byte]0)
    $bw.Write([byte]0)
    $bw.Write([uint16]1)
    $bw.Write([uint16]32)
    $bw.Write([uint32]$data.Length)
    $bw.Write([uint32]$offset)
    $offset += $data.Length
}
foreach ($fr in $frames) {
    $data = [byte[]]$fr[1]
    $bw.Write($data)
}
$bw.Close(); $fs.Close()
Write-Host "Wrote $outPath ($((Get-Item $outPath).Length) bytes)"
