$ErrorActionPreference = 'Stop'
& node (Join-Path $PSScriptRoot 'serve-recovery.mjs')
