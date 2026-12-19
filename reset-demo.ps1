$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$demo = Get-Item -LiteralPath (Join-Path $PSScriptRoot 'data')
if (($demo.Attributes -band [IO.FileAttributes]::ReparsePoint) -or !$demo.PSIsContainer -or !(Test-Path -LiteralPath (Join-Path $demo.FullName 'demo.sqlite'))) { throw 'Expected a local demo directory.' }
if ((Read-Host 'Stop NEXORA first. Type ARCHIVE DEMO to preserve the entire data folder and start fresh') -cne 'ARCHIVE DEMO') { throw 'Cancelled' }
$archive = 'data-archive-' + (Get-Date -Format 'yyyyMMdd-HHmmss')
Rename-Item -LiteralPath $demo.FullName -NewName $archive
Write-Output "Preserved in $archive. Run node server.js for a fresh demonstration."
