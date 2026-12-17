# Prepare a fresh local simulator. Existing input and cache directories are read only.
param([Parameter(Mandatory=$true)][string]$Run,[Parameter(Mandatory=$true)][string]$Sources)
$ErrorActionPreference='Stop'
if (Test-Path -LiteralPath $Run) { throw 'Choose an empty new run location' }
$root=(New-Item -ItemType Directory -Path $Run).FullName
$b=Join-Path $PSScriptRoot '../benchmark_extension'
$src=(Resolve-Path -LiteralPath $Sources).Path
$priorData=$env:EBRE_DATA
$priorUtf=$env:PYTHONUTF8
try {
    $env:PYTHONUTF8='1'
    $env:EBRE_DATA=(New-Item -ItemType Directory -Path "$root/data").FullName
    Copy-Item -LiteralPath "$src/agentdojo.zip","$src/tau-source.zip" -Destination $env:EBRE_DATA
    & uv venv --offline --python 3.12.10 "$root/env"
    if ($LASTEXITCODE) {throw 'Offline Python environment unavailable'}
    $python="$root/env/Scripts/python.exe"
    & uv pip install --offline --link-mode copy --python $python -r "$b/packages.lock"
    if ($LASTEXITCODE) {throw 'Offline dependency cache incomplete'}
    & $python -B "$b/prepare.py"
    if ($LASTEXITCODE) {throw 'Offline source check failed'}
} finally {
    $env:PYTHONUTF8=$priorUtf
    $env:EBRE_DATA=$priorData
}
