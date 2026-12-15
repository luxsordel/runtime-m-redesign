# Windows only. Hold a temporary system request on AC power. Do not keep the display on.
param(
  [ValidateRange(1, 720)][int]$Minutes = 480,
  [switch]$Stop,
  [switch]$Status,
  [switch]$Worker
)
$ErrorActionPreference = 'Stop'
$folder = Join-Path $PSScriptRoot '../.local'
$marker = Join-Path $folder 'awake-until.txt'
if ($Stop) {
  if (Test-Path -LiteralPath $marker) { Remove-Item -LiteralPath $marker }
  return
}
if ($Status) {
  if (Test-Path -LiteralPath $marker) { Get-Content -LiteralPath $marker } else { 'Inactive' }
  return
}
if (!$Worker) {
  if (Test-Path -LiteralPath $marker) { throw 'Existing request. Check -Status, then use -Stop before restarting.' }
  New-Item -ItemType Directory -Force -Path $folder | Out-Null
  $child = Start-Process -FilePath (Join-Path $PSHOME 'pwsh.exe') -WindowStyle Hidden -PassThru -ArgumentList @(
    '-NoProfile', '-NonInteractive', '-File', ('"' + $PSCommandPath + '"'), '-Worker', '-Minutes', $Minutes
  )
  for ($i=0; $i -lt 50; $i++) {
    if (Test-Path -LiteralPath $marker) { Get-Content -LiteralPath $marker; return }
    if ($child.HasExited) { break }
    Start-Sleep -Milliseconds 200
  }
  throw 'Could not confirm awake request. Check AC power and PowerShell policy.'
}
Add-Type -AssemblyName System.Windows.Forms
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class RuntimePower {
  [DllImport("kernel32.dll")]
  public static extern uint SetThreadExecutionState(uint flags);
}
'@
function Test-ExternalPower {
  return [System.Windows.Forms.SystemInformation]::PowerStatus.PowerLineStatus -eq 'Online'
}
if (!(Test-ExternalPower)) { throw 'AC power required' }
$until = [DateTimeOffset]::Now.AddMinutes($Minutes)
$ticket = "PID $PID until $($until.ToString('o'))"
if (![RuntimePower]::SetThreadExecutionState(2147483649)) { throw 'Power request denied' }
try {
  Set-Content -LiteralPath $marker -Value $ticket -Encoding Ascii
  while ([DateTimeOffset]::Now -lt $until -and (Test-ExternalPower) -and
    (Test-Path -LiteralPath $marker) -and (Get-Content -LiteralPath $marker) -eq $ticket) {
    Start-Sleep -Seconds 3
  }
} finally {
  [void][RuntimePower]::SetThreadExecutionState(2147483648)
  if ((Test-Path -LiteralPath $marker) -and (Get-Content -LiteralPath $marker) -eq $ticket) {
    Remove-Item -LiteralPath $marker
  }
}
