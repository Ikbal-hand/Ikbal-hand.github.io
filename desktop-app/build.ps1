$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$icoPath = Join-Path $PSScriptRoot "app.ico"
$csPath = Join-Path $PSScriptRoot "Program.cs"
$exePath = Join-Path $root "PortfolioStudio.exe"
$cscPath = "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"

if (-not (Test-Path $cscPath)) {
  throw "csc.exe not found at $cscPath"
}

# 1. Generate 64x64 Black & Red IH monogram ICO (PNG-inside-ICO)
Add-Type -AssemblyName System.Drawing
$size = 64
$bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias

$bg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 13, 13, 15))
$white = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 250, 250, 250))
$red = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 225, 29, 46))

$g.FillRectangle($bg, 0, 0, $size, $size)
$g.FillRectangle($white, 15, 18, 7, 28)
$g.FillRectangle($white, 28, 18, 7, 28)
$g.FillRectangle($white, 41, 18, 7, 28)
$g.FillRectangle($white, 28, 29, 20, 6)
$g.FillRectangle($red, 45, 11, 8, 8)

$bg.Dispose(); $white.Dispose(); $red.Dispose(); $g.Dispose()

$pngStream = New-Object System.IO.MemoryStream
$bmp.Save($pngStream, [System.Drawing.Imaging.ImageFormat]::Png)
$pngBytes = $pngStream.ToArray()
$pngStream.Dispose()
$bmp.Dispose()

$fs = New-Object System.IO.FileStream($icoPath, [System.IO.FileMode]::Create)
$bw = New-Object System.IO.BinaryWriter($fs)
$bw.Write([UInt16]0)
$bw.Write([UInt16]1)
$bw.Write([UInt16]1)
$bw.Write([Byte]64)
$bw.Write([Byte]64)
$bw.Write([Byte]0)
$bw.Write([Byte]0)
$bw.Write([UInt16]1)
$bw.Write([UInt16]32)
$bw.Write([UInt32]$pngBytes.Length)
$bw.Write([UInt32]22)
$bw.Write($pngBytes)
$bw.Close()
$fs.Close()

# 2. Compile PortfolioStudio.exe
& $cscPath `
  /nologo `
  /target:winexe `
  /optimize+ `
  "/win32icon:$icoPath" `
  /r:System.Windows.Forms.dll `
  /r:System.Drawing.dll `
  /r:System.Net.Http.dll `
  /r:System.Web.Extensions.dll `
  "/out:$exePath" `
  "$csPath"

if ($LASTEXITCODE -ne 0) {
  throw "Compilation failed with exit code $LASTEXITCODE"
}

Get-Item $exePath | Select-Object Name, Length, LastWriteTime
