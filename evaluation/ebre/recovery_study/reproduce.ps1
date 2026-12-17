# Default path checks existing rows with a prepared offline environment.
param([Parameter(Mandatory=$true)][string]$Run,
      [switch]$Generate,[string]$Runtime,[string]$Weights3,[string]$Weights7)
$ErrorActionPreference='Stop'
$root=(Resolve-Path -LiteralPath $Run).Path
$python="$root/env/Scripts/python.exe"
$priorData=$env:EBRE_DATA
$priorUtf=$env:PYTHONUTF8
function Invoke-StudyPython {
    & $python -B @args
    if ($LASTEXITCODE) {throw "Failure in $($args[0])"}
}
try {
    $env:PYTHONUTF8='1'
    $env:EBRE_DATA="$root/data"
    Invoke-StudyPython "$PSScriptRoot/../benchmark_extension/prepare.py"
    Invoke-StudyPython "$PSScriptRoot/test_recovery.py"
    Invoke-StudyPython "$PSScriptRoot/report.py"
    & node "$PSScriptRoot/check.mjs"
    if ($LASTEXITCODE) { throw 'Node comparison failed' }
    Invoke-StudyPython "$PSScriptRoot/witness.py"
    Invoke-StudyPython "$PSScriptRoot/probe.py"
    if ($Generate) {
        if (!$Runtime -or !$Weights3 -or !$Weights7) {throw 'Specify runtime and both local model paths'}
        $dest=(Join-Path $root 'generated')
        if (Test-Path -LiteralPath $dest) {throw 'Use a fresh offline run directory'}
        New-Item -ItemType Directory -Path $dest | Out-Null
        foreach ($group in 'original','extension','continued') {
            Invoke-StudyPython "$PSScriptRoot/run.py" $dest $Runtime $Weights3 '3B' $group
        }
        Invoke-StudyPython "$PSScriptRoot/run.py" $dest $Runtime $Weights7 '7B' original
        Invoke-StudyPython "$PSScriptRoot/probe.py" $dest $Runtime $Weights3
        Invoke-StudyPython "$PSScriptRoot/verify.py" $dest "$dest/evidence"
        Copy-Item -LiteralPath "$dest/probe.json" -Destination "$dest/evidence"
        Invoke-StudyPython "$PSScriptRoot/report.py" "$dest/evidence" --write
        Invoke-StudyPython "$PSScriptRoot/compare.py" "$dest/evidence"
        Invoke-StudyPython "$PSScriptRoot/probe.py" "$dest/evidence"
    }
} finally {
    $env:PYTHONUTF8=$priorUtf
    $env:EBRE_DATA=$priorData
}
