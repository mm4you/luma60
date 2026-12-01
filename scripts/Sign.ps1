[CmdletBinding()]
param(
    [Parameter(Mandatory)][ValidatePattern('^[A-Fa-f0-9]{40}$')][string]$Thumbprint,
    [string]$Executable = (Join-Path $PSScriptRoot '../dist/Luma60.exe'),
    [uri]$TimestampUrl = 'http://timestamp.digicert.com',
    [string]$SignTool = 'signtool.exe'
)

$ErrorActionPreference = 'Stop'
$exe = (Get-Item -LiteralPath $Executable).FullName
$certificate = Get-Item -LiteralPath "Cert:\CurrentUser\My\$Thumbprint"
if (-not $certificate.HasPrivateKey -or $certificate.NotAfter -le (Get-Date) -or $certificate.NotBefore -ge (Get-Date)) {
    throw 'The signing certificate must be current and have an accessible private key.'
}
$directory = Split-Path -Parent $exe
$stage = Join-Path $directory ('.signing-' + [Guid]::NewGuid().ToString('N') + '.exe')
$backup = $stage + '.bak'
try {
    [IO.File]::Copy($exe, $stage)
    & $SignTool sign /sha1 $Thumbprint /fd SHA256 /tr $TimestampUrl.AbsoluteUri /td SHA256 $stage
    if ($LASTEXITCODE -ne 0) { throw 'SignTool signing failed.' }
    & $SignTool verify /pa /all /tw /v $stage
    if ($LASTEXITCODE -ne 0) { throw 'Authenticode trust or timestamp verification failed.' }
    [IO.File]::Replace($stage, $exe, $backup)
} finally {
    if (Test-Path -LiteralPath $stage) { Remove-Item -LiteralPath $stage }
    if (Test-Path -LiteralPath $backup) { Remove-Item -LiteralPath $backup }
}
$artifacts = @($exe)
$html = Join-Path $directory 'Luma60.html'
if (Test-Path -LiteralPath $html) { $artifacts += $html }
$lines = Get-FileHash -LiteralPath $artifacts -Algorithm SHA256 | ForEach-Object {
    "$($_.Hash.ToLowerInvariant())  $([IO.Path]::GetFileName($_.Path))"
}
[IO.File]::WriteAllLines((Join-Path $directory 'SHA256SUMS.txt'), [string[]]$lines, [Text.UTF8Encoding]::new($false))
