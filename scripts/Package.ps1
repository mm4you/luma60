[CmdletBinding()]
param(
    [string]$BuildDirectory = (Join-Path $PSScriptRoot '../dist'),
    [string]$PackagePath = (Join-Path $PSScriptRoot '../dist/Luma60-Windows.zip'),
    [switch]$RequireTrustedSignature
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$build = (Get-Item -LiteralPath $BuildDirectory).FullName
$package = [IO.Path]::GetFullPath($PackagePath)
$manifest = Join-Path $build 'SHA256SUMS.txt'
$binaries = @('Luma60.exe', 'Luma60.html')
$expected = @{}
foreach ($line in Get-Content -LiteralPath $manifest) {
    if ($line -notmatch '^([0-9a-fA-F]{64})  (Luma60\.(exe|html))$') { throw "Invalid checksum line: $line" }
    if ($expected.ContainsKey($Matches[2])) { throw "Duplicate checksum for $($Matches[2])" }
    $expected.Add($Matches[2], $Matches[1])
}
foreach ($name in $binaries) {
    $actual = Get-FileHash -LiteralPath (Join-Path $build $name) -Algorithm SHA256
    if ($actual.Hash -ne $expected[$name]) { throw "SHA-256 mismatch for $name" }
}
if ($RequireTrustedSignature) {
    $signature = Get-AuthenticodeSignature -LiteralPath (Join-Path $build 'Luma60.exe')
    if ($signature.Status -ne 'Valid' -or -not $signature.TimeStamperCertificate) {
        throw 'Packaging requires a trusted, timestamped Authenticode signature.'
    }
}

Add-Type -AssemblyName System.IO.Compression.FileSystem
$temporary = $package + '.' + [Guid]::NewGuid().ToString('N') + '.tmp'
$backup = $temporary + '.bak'
try {
    $archive = [IO.Compression.ZipFile]::Open($temporary, [IO.Compression.ZipArchiveMode]::Create)
    try {
        foreach ($name in ($binaries + 'SHA256SUMS.txt')) {
            [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive,(Join-Path $build $name),$name)
        }
        [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive,(Join-Path $root 'docs/windows-quickstart.md'),'README.md')
        foreach ($name in @('docs/hardware-check.md','THIRD-PARTY-NOTICES.txt','assets/fonts/OFL.txt','assets/icons/LICENSE.txt')) {
            [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive,(Join-Path $root $name),$name)
        }
    } finally { $archive.Dispose() }
    if ([IO.File]::Exists($package)) { [IO.File]::Replace($temporary,$package,$backup) }
    else { [IO.File]::Move($temporary,$package) }
} finally {
    if ([IO.File]::Exists($temporary)) { [IO.File]::Delete($temporary) }
    if ([IO.File]::Exists($backup)) { [IO.File]::Delete($backup) }
}
$digest = (Get-FileHash -LiteralPath $package -Algorithm SHA256).Hash.ToLowerInvariant()
Set-Content -LiteralPath ($package+'.sha256') -Value "$digest  $([IO.Path]::GetFileName($package))" -Encoding ascii
