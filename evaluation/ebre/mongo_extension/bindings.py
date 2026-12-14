"""Run original V5.3 tests without substituting derived records for absent historical ledgers."""
import argparse, hashlib, json, os, shutil, subprocess, tempfile, zipfile
from pathlib import Path
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
REV="bac31e755bc81a1eef7d068687cc1340ce53ee72"
TREE="research_recovery/v53_security_acceptance_20261127_001/candidate"
CORE="9ed03a1c2c6bf8e72cc99aa408bf791f878884a13b60e8587453345a15977158"
RUNNER="26a3397162c204660792f171699498861e317bd9c859ff042f890e1bf2a032cf"
def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()
def tree(base,folders):
    paths=sorted((p.relative_to(base).as_posix() for folder in folders for p in (base/folder).rglob("*") if p.is_file()))
    entries=[dict(path=n,sha256=sha(base/n)) for n in paths]
    return entries,hashlib.sha256(json.dumps(entries,sort_keys=True,separators=(",",":")).encode()).hexdigest()
def verify(root):
    lock=json.loads((root/"RUNNER_SOURCE_BINDING.json").read_bytes())
    core=root/"synthetic_core_candidate"
    _,original=tree(core/"upstream_core",["src"])
    files,runner=tree(root,["src",*["synthetic_core_candidate/"+x for x in ("runtime/src","runtime/vendor","src","native_sources","upstream_wire")]])
    if original!=CORE or runner!=RUNNER or files!=lock["entries"] or lock["runnerSourceSha256"]!=RUNNER or lock["originalCoreSha256"]!=CORE:
        raise ValueError("Candidate does not match pinned sources")
    for f,digest in lock["interfaceFiles"].items():
        if sha(core/"interface"/f)!=digest:raise ValueError(f)
    return dict(core=original,runner=runner,entries=len(files),interfaces=len(lock["interfaceFiles"]))
def run(dest,binding):
    dest.mkdir(parents=True,exist_ok=False)
    env={k:v for k,v in os.environ.items() if k.upper() in ("PATH","SYSTEMROOT","TEMP","TMP","HOME","USERPROFILE","WINDIR","LOCALAPPDATA")}
    with tempfile.TemporaryDirectory(dir=ROOT/"tmp") as tmp:
        p=Path(tmp)
        subprocess.run(["git","-c","core.autocrlf=false","archive","--format=zip","--output",str(p/"src.zip"),REV+":"+TREE],cwd=ROOT,check=True)
        with zipfile.ZipFile(p/"src.zip") as z:z.extractall(p)
        proof=verify(p)
        proof.update(revision=REV,adapter=sha(HERE/"portable-paths.ts"))
        # Verify that a changed file really fails the original static check.
        target=p/"src/response_boundary.ts"
        raw=target.read_bytes()
        try:
            target.write_bytes(raw+b" ")
            try:verify(p)
            except ValueError:proof["changed_source_refused"]=True
            else:raise RuntimeError("Changed source was accepted")
        finally:target.write_bytes(raw)
        output=p/"logs/check"
        output.mkdir(parents=True)
        (p/"artifacts").mkdir()
        if binding:
            source=Path(json.loads(binding.read_bytes())["installedSourceRoot"])
            if not source.is_absolute() or not (source/"artifacts").is_dir():raise ValueError("Expected original installedSourceRoot")
            shutil.copyfile(binding,p/"UPSTREAM_SOURCE_BINDING.json")
            proof["binding_sha256"]=sha(binding)
        cmd=["bun","--no-env-file","--no-install","--preload",str(HERE/"portable-paths.ts"),"tests/boundary.test.ts",str(p/"logs")+"/check"]
        proc=subprocess.run(cmd,cwd=p,env=env,capture_output=True,timeout=240)
        raw=proc.stdout.decode(errors="replace")
        proof["transformations"]=[line for line in raw.splitlines() if line.startswith("PORTABLE")]
        if not (output/"TEST_RESULTS.json").exists():
            raise RuntimeError(proc.stderr.decode(errors="replace")[:1000])
        result=json.loads((output/"TEST_RESULTS.json").read_bytes())
        for t in result["tests"]:
            t.pop("stack",None)
            if binding and "historical reconciliation" in t["name"] and "error" in t:
                t["error"]="Original history check failed"
        assert result["total"]==53 and result["networkAttempts"]==0
        assert verify(p)["runner"]==RUNNER
        proof.update(suite_exit=proc.returncode,passed=result["passed"],failed=result["failed"],
                     original_history_supplied=bool(binding))
        (dest/"pins.json").write_text(json.dumps(proof,indent=2))
        (dest/"tests.json").write_text(json.dumps(result,indent=2))
        print(proof)
        print([(t["name"],t.get("error")) for t in result["tests"] if t["status"]=="FAIL"])
        return proc.returncode
if __name__=="__main__":
    a=argparse.ArgumentParser()
    a.add_argument("out",type=Path)
    a.add_argument("--history-binding",type=Path)
    args=a.parse_args()
    raise SystemExit(run(args.out,args.history_binding))
