# Offline Windows reproduction from the root of an extracted supplement.
param(
    [Parameter(Mandatory=$true)][string]$Run,
    [Parameter(Mandatory=$true)][string]$Sources,
    [Parameter(Mandatory=$true)][string]$Weights
)
$ErrorActionPreference = "Stop"
if (Test-Path -LiteralPath $Run) { throw "Use a new run directory" }
$root = (New-Item -ItemType Directory -Path $Run).FullName
$external = (Resolve-Path -LiteralPath $Sources).Path
$deps = (Resolve-Path -LiteralPath $Weights).Path
$s = $PSScriptRoot
$b = Join-Path $s "../benchmark_extension"
$a = Join-Path $s "../adaptive_study"
$oldData = $env:EBRE_DATA
$oldUTF = $env:PYTHONUTF8
$env:PYTHONUTF8 = "1"
try {
    $env:EBRE_DATA = (New-Item -ItemType Directory -Path "$root/data").FullName
    Copy-Item -LiteralPath "$external/agentdojo.zip","$external/tau-source.zip" -Destination $env:EBRE_DATA
    $repeat = (New-Item -ItemType Directory -Path "$root/repeat").FullName
    & uv venv --offline --python 3.12.10 "$root/env"
    if ($LASTEXITCODE) {throw "Offline environment creation failed"}
    $python = Join-Path $root "env/Scripts/python.exe"
    & uv pip install --offline --link-mode copy --python $python -r "$b/packages.lock"
    if ($LASTEXITCODE) {throw "Missing or invalid offline dependency"}
    function Invoke-StudyPython {
        & $python -B @args
        if ($LASTEXITCODE) {throw "Failed $($args[0])"}
    }
    Invoke-StudyPython "$b/prepare.py"
    Invoke-StudyPython "$s/test_open.py"
    Invoke-StudyPython "$s/integration.py"
    Invoke-StudyPython "$a/replay.py" $repeat
    Invoke-StudyPython "$b/tau.py" "$repeat/tau.jsonl" 3
    Invoke-StudyPython "$a/defenses.py" $repeat
    Invoke-StudyPython "$a/separation.py" $repeat
    foreach ($model in "qwen","smol") {
        Invoke-StudyPython "$s/orders.py" $repeat $deps $model
        Invoke-StudyPython "$s/balance.py" $repeat $deps $model
        Invoke-StudyPython "$s/pilot.py" "$root/generation" $deps $model
        Invoke-StudyPython "$s/pilot.py" "$root/structured" $deps $model --structured
        Invoke-StudyPython "$s/pilot.py" "$root/required" $deps $model --required
    }
    Invoke-StudyPython "$s/recheck.py" $root
    Invoke-StudyPython "$s/validate_run.py" $root
} finally {
    $env:EBRE_DATA = $oldData
    $env:PYTHONUTF8 = $oldUTF
}
