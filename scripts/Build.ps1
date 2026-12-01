[CmdletBinding()]
param([string]$OutputDirectory = 'dist',[switch]$WebOnly)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
if (-not [IO.Path]::IsPathRooted($OutputDirectory)) {
    $OutputDirectory = Join-Path $root $OutputDirectory
}
$output = (New-Item -ItemType Directory -Force -Path $OutputDirectory).FullName
$utf8 = [Text.UTF8Encoding]::new($false)
function Read-Source([string]$Path) {
    [IO.File]::ReadAllText((Join-Path $root $Path), $utf8).Replace("`r`n", "`n")
}
$page = Read-Source 'src/web/index.html'
$logo = [IO.File]::ReadAllBytes((Join-Path $root 'assets/brand/Luma60.svg'))
$page = $page.Replace('LUMA60_LOGO_DATA', 'data:image/svg+xml;base64,' + [Convert]::ToBase64String($logo))
$darkLogo = [IO.File]::ReadAllBytes((Join-Path $root 'assets/brand/Luma60-dark.svg'))
$page = $page.Replace('LUMA60_DARK_LOGO_DATA', 'data:image/svg+xml;base64,' + [Convert]::ToBase64String($darkLogo))
$css = @('src/web/foundation.css','src/web/keyboard.css','src/web/inspector.css') | ForEach-Object { Read-Source $_ }
$css = $css -join [Environment]::NewLine
$font = [IO.File]::ReadAllBytes((Join-Path $root 'assets/fonts/ObelMono-VF.woff2'))
$css = $css.Replace('OBEL_FONT_DATA', 'data:font/woff2;base64,' + [Convert]::ToBase64String($font))
foreach ($iconName in 'sun','moon') {
    $iconData = [IO.File]::ReadAllBytes((Join-Path $root "assets/icons/$iconName.svg"))
    $css = $css.Replace(('LUMA60_' + $iconName.ToUpperInvariant() + '_DATA'), 'data:image/svg+xml;base64,' + [Convert]::ToBase64String($iconData))
}
$modules = @(
    'src/colors.js', 'src/device/led-balance.js', 'src/device/mad60-model.js', 'src/device/mad60.js', 'src/device/registry.js',
    'src/web/draft.js', 'src/web/inspector.js', 'src/web/keyboard.js', 'src/web/lighting-preview.js',
    'src/web/preset-files.js', 'src/web/theme.js', 'src/web/webhid-ui.js', 'src/web/led-balance-ui.js', 'src/web/live-breathing.js', 'src/web/usb-diagnostics.js', 'src/web/app.js'
)
$comment = @('THIRD-PARTY-NOTICES.txt','assets/fonts/OFL.txt','assets/icons/LICENSE.txt') | ForEach-Object { Read-Source $_ }
$comment = $comment -join [Environment]::NewLine
$nl = [Environment]::NewLine
$presetFiles = Get-ChildItem -LiteralPath (Join-Path $root 'presets') -File -Filter '*.json' | Sort-Object Name
$presets = @($presetFiles | ForEach-Object { Read-Source ('presets/' + $_.Name) }) -join (',' + $nl)
$javascript = @(
    '/*', $comment, '*/', '(() => {', "'use strict';", ('const BUNDLED_PRESETS = [' + $presets + '];'),
    (($modules | ForEach-Object { Read-Source $_ }) -join $nl), '})();'
) -join $nl
$sha256 = [Security.Cryptography.SHA256]::Create()
try { $digest = [Convert]::ToBase64String($sha256.ComputeHash($utf8.GetBytes($javascript.Replace("`r`n", "`n").Replace("`r", "`n")))) }
finally { $sha256.Dispose() }
$page = $page.Replace("script-src 'unsafe-inline'", "script-src 'sha256-$digest'")
$page = $page.Replace('<!-- INLINE_CSS -->', '<style>' + $css + '</style>')
$page = $page.Replace('<!-- INLINE_JS -->', '<script>' + $javascript + '</script>')
$html = Join-Path $output 'Luma60.html'
[IO.File]::WriteAllText($html, $page, $utf8)
if ($WebOnly) { return }

$exe = Join-Path $output 'Luma60.exe'
$csc = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
$launcher = Join-Path $root 'src/launcher/Program.cs'
$icon = Join-Path $root 'assets/brand/Luma60.ico'
$options = @('/nologo','/target:winexe','/optimize+','/platform:anycpu','/codepage:65001','/reference:System.Windows.Forms.dll',"/out:$exe","/resource:$html,Luma60.html")
if (Test-Path -LiteralPath $icon) { $options += "/win32icon:$icon" }
& $csc @options $launcher
if ($LASTEXITCODE -ne 0) { throw 'Build .exe failed.' }
$hashes = Get-FileHash -LiteralPath $exe,$html -Algorithm SHA256
$lines = $hashes | ForEach-Object { "$($_.Hash.ToLowerInvariant())  $([IO.Path]::GetFileName($_.Path))" }
[IO.File]::WriteAllLines((Join-Path $output 'SHA256SUMS.txt'), [string[]]$lines, $utf8)
