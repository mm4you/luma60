[CmdletBinding()]
param([string]$Source = (Join-Path $PSScriptRoot '../assets/brand/Luma60-app-icon.png'),
      [string]$Destination = (Join-Path $PSScriptRoot '../assets/brand/Luma60.ico'))

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$sourcePath = (Get-Item -LiteralPath $Source).FullName
$target = [IO.Path]::GetFullPath($Destination)
$sourceImage = [Drawing.Image]::FromFile($sourcePath)
$sizes = @(16,24,32,48,64,128,256)
$frames = [Collections.Generic.List[byte[]]]::new()
try {
    $sample = [Drawing.Rectangle]::new(0,0,$sourceImage.Width,$sourceImage.Height)
    foreach ($size in $sizes) {
        $image = [Drawing.Bitmap]::new($size, $size, [Drawing.Imaging.PixelFormat]::Format32bppArgb)
        $graphics = [Drawing.Graphics]::FromImage($image)
        $buffer = [IO.MemoryStream]::new()
        try {
            $graphics.Clear([Drawing.Color]::Transparent)
            $graphics.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
            $scale = $size / [Math]::Max($sourceImage.Width,$sourceImage.Height)
            $width = [int][Math]::Round($sourceImage.Width * $scale)
            $height = [int][Math]::Round($sourceImage.Height * $scale)
            $box = [Drawing.Rectangle]::new([int](($size-$width)/2),[int](($size-$height)/2),$width,$height)
            $graphics.DrawImage($sourceImage, $box, $sample, [Drawing.GraphicsUnit]::Pixel)
            $image.Save($buffer, [Drawing.Imaging.ImageFormat]::Png)
            $frames.Add($buffer.ToArray())
        } finally {
            $buffer.Dispose()
            $graphics.Dispose()
            $image.Dispose()
        }
    }
} finally { $sourceImage.Dispose() }

$writer = [IO.BinaryWriter]::new([IO.File]::Create($target))
try {
    $writer.Write([uint16]0)
    $writer.Write([uint16]1)
    $writer.Write([uint16]$frames.Count)
    $offset = 6 + 16 * $frames.Count
    for ($n=0; $n -lt $frames.Count; $n++) {
        $dimension = [byte]($sizes[$n] % 256)
        $writer.Write($dimension)
        $writer.Write($dimension)
        $writer.Write([uint16]0)
        $writer.Write([uint16]1)
        $writer.Write([uint16]32)
        $writer.Write([uint32]$frames[$n].Length)
        $writer.Write([uint32]$offset)
        $offset += $frames[$n].Length
    }
    foreach ($frame in $frames) { $writer.Write($frame) }
} finally { $writer.Dispose() }
