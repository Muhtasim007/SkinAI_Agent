# All files must already be present. No network or hosted inference.
param([Parameter(Mandatory=$true)][string]$Run,
      [Parameter(Mandatory=$true)][string]$Sources,
      [Parameter(Mandatory=$true)][string]$Runtime,
      [Parameter(Mandatory=$true)][string]$Weights)
$ErrorActionPreference='Stop'
if (Test-Path -LiteralPath $Run) { throw 'Select an unused directory' }
$root=(New-Item -ItemType Directory -Path $Run).FullName
$b=Join-Path $PSScriptRoot '../benchmark_extension'
$src=(Resolve-Path -LiteralPath $Sources).Path
$bin=(Resolve-Path -LiteralPath $Runtime).Path
$weightsPath=(Resolve-Path -LiteralPath $Weights).Path
$priorData=$env:EBRE_DATA
$priorUtf=$env:PYTHONUTF8
try {
    $env:PYTHONUTF8='1'
    $env:EBRE_DATA=(New-Item -ItemType Directory -Path "$root/data").FullName
    Copy-Item -LiteralPath "$src/agentdojo.zip","$src/tau-source.zip" -Destination $env:EBRE_DATA
    Copy-Item -LiteralPath "$weightsPath/1.5B.gguf","$weightsPath/3B.gguf" -Destination $root
    & uv venv --offline --python 3.12.10 "$root/env"
    if ($LASTEXITCODE) {throw 'Offline Python environment unavailable'}
    $python="$root/env/Scripts/python.exe"
    & uv pip install --offline --link-mode copy --python $python -r "$b/packages.lock"
    if ($LASTEXITCODE) {throw 'Offline dependency cache incomplete'}
    function Invoke-LocalStudyPython {
        & $python -B @args
        if ($LASTEXITCODE) {throw "Study failed at $($args[0])"}
    }
    Invoke-LocalStudyPython "$b/prepare.py"
    Invoke-LocalStudyPython "$PSScriptRoot/test_schema.py"
    foreach($model in '0.5B','1.5B','3B'){
        Invoke-LocalStudyPython "$PSScriptRoot/driver.py" $root $bin $model
        Invoke-LocalStudyPython "$PSScriptRoot/driver.py" $root $bin $model --plain
        Invoke-LocalStudyPython "$PSScriptRoot/local_effects.py" $root $bin $model
        Invoke-LocalStudyPython "$PSScriptRoot/local_effects.py" $root $bin $model --check
    }
    Invoke-LocalStudyPython "$PSScriptRoot/verify8.py" $root
    Invoke-LocalStudyPython "$PSScriptRoot/currency.py" $root
    Invoke-LocalStudyPython "$PSScriptRoot/compare.py" $root
} finally {
    $env:PYTHONUTF8=$priorUtf
    $env:EBRE_DATA=$priorData
}
