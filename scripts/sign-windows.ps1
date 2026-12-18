<#
.SYNOPSIS
    Signs Windows executables in .\release\ using a local code-signing certificate.
.DESCRIPTION
    Generates (or reuses) a self-signed Code Signing certificate in CurrentUser\My,
    optionally installs it into CurrentUser\Root and CurrentUser\TrustedPublisher so
    your local Windows machine trusts the publisher without SmartScreen/UAC warnings,
    and signs all .exe files in .\release\.

    Note: A self-signed certificate only removes warnings on machines where the
    public .cer is trusted. Public distribution without warnings requires a
    certificate from a trusted CA (e.g., DigiCert, Sectigo, SSL.com, or Azure Trusted Signing).
#>
[CmdletBinding()]
param(
    [string]$Subject = "CN=SysEng KPI Studio Publisher",
    [switch]$TrustLocally,
    [string]$ReleaseDir = (Join-Path $PSScriptRoot "..\release")
)

$ErrorActionPreference = "Stop"

$cert = Get-ChildItem Cert:\CurrentUser\My -CodeSigningCert |
    Where-Object { $_.Subject -eq $Subject -and $_.NotAfter -gt (Get-Date) } |
    Select-Object -First 1

if (-not $cert) {
    Write-Host "Creating self-signed code signing certificate: $Subject" -ForegroundColor Cyan
    $cert = New-SelfSignedCertificate `
        -Type CodeSigningCert `
        -Subject $Subject `
        -CertStoreLocation "Cert:\CurrentUser\My" `
        -NotAfter (Get-Date).AddYears(3)
}

if ($TrustLocally) {
    $cerPath = Join-Path $ReleaseDir "SysEngKPIStudio-LocalPublisher.cer"
    if (-not (Test-Path $ReleaseDir)) { New-Item -ItemType Directory -Force -Path $ReleaseDir | Out-Null }
    Export-Certificate -Cert $cert -FilePath $cerPath -Force | Out-Null
    Import-Certificate -FilePath $cerPath -CertStoreLocation "Cert:\CurrentUser\Root" | Out-Null
    Import-Certificate -FilePath $cerPath -CertStoreLocation "Cert:\CurrentUser\TrustedPublisher" | Out-Null
    Write-Host "Trusted certificate installed in CurrentUser\Root and CurrentUser\TrustedPublisher." -ForegroundColor Green
}

$exeFiles = Get-ChildItem -Path $ReleaseDir -Filter "*.exe" -ErrorAction SilentlyContinue
if (-not $exeFiles) {
    Write-Warning "No .exe files found in $ReleaseDir. Run 'npm run dist:win' first."
    exit 0
}

foreach ($exe in $exeFiles) {
    Write-Host "Signing $($exe.Name)..." -ForegroundColor Cyan
    $sig = Set-AuthenticodeSignature -FilePath $exe.FullName -Certificate $cert -HashAlgorithm SHA256 -TimestampServer "http://timestamp.digicert.com"
    if ($sig.Status -ne "Valid" -and $sig.Status -ne "UnknownError") {
        Write-Warning "Signature status for $($exe.Name): $($sig.Status) ($($sig.StatusMessage))"
    } else {
        Write-Host "Signed $($exe.Name): $($sig.Status)" -ForegroundColor Green
    }
}
