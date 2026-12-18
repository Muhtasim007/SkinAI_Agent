"""Run only against a new disposable loopback mongod. No credentials inherited."""
import os, sys, secrets, subprocess, socket, tempfile, time, shutil, json
from pathlib import Path
root=Path(__file__).resolve().parents[3]
app=root/"tmp/review-app-local/apps/backend"
def run(dest, standalone, multi_process=False):
    dest.mkdir(exist_ok=False,parents=True)
    for d in (app,app.parent,app/"apps/backend"):
        if (d/".env").exists() or (d/".env.local").exists():
            raise RuntimeError("Use a clean test copy")
    for section in ["src","tests"]:
        for f in (root/"apps/backend"/section).rglob("*.ts"):
            target=app/f.relative_to(root/"apps/backend")
            target.parent.mkdir(exist_ok=True,parents=True)
            if not target.exists() or target.read_bytes()!=f.read_bytes():
                shutil.copyfile(f,target)
    with socket.socket() as s:
        s.bind(("127.0.0.1",0))
        port=str(s.getsockname()[1])
    env={k:v for k,v in os.environ.items() if k.upper() in ("SYSTEMROOT","USERPROFILE","HOME","WINDIR","PATH","TEMP","TMP","LOCALAPPDATA")}
    env.update(NODE_ENV="test",OPENAI_API_KEY="",CART_RELEASE_KEY=secrets.token_hex(32),
       EBRE_PORT=port,EBRE_MODE="standalone" if standalone else "replica",
       MONGO_DB_NAME="ebre_"+secrets.token_hex(8))
    if multi_process:
        if standalone:
            raise ValueError("Multiple application instances require replica mode")
        env["EBRE_MULTI_PROCESS"]="1"
    with tempfile.TemporaryDirectory(dir=root/"tmp") as work:
        cmd=[str(root/"tmp/mongod.exe"),"--bind_ip","127.0.0.1","--port",port,"--dbpath",work,
             "--logpath",str(Path(work)/"mongo.log"),"--wiredTigerCacheSizeGB","0.25","--setParameter","diagnosticDataCollectionEnabled=false"]
        if not standalone: cmd+=["--replSet","ebreLocal","--oplogSize","64"]
        with (dest/"startup.txt").open("xb") as log:
            proc=subprocess.Popen(cmd,env=env,stdout=log,stderr=log,creationflags=getattr(subprocess,"CREATE_NO_WINDOW",0))
        try:
            for _ in range(150):
                if proc.poll() is not None:raise RuntimeError(f"mongod exit {proc.returncode}")
                try:
                    with socket.create_connection(("127.0.0.1",int(port)),timeout=.3):break
                except OSError:time.sleep(.2)
            else:raise TimeoutError("mongod did not start")
            with (dest/"run.txt").open("xb") as log:
                result=subprocess.run(["bun","--no-env-file","--no-install","tests/mongo-release.ts"],
                    cwd=app,env=env,stdout=log,stderr=subprocess.STDOUT,timeout=240)
            print((dest/"run.txt").read_text(encoding="utf8",errors="replace")[-1400:])
            (dest/"status.json").write_text(json.dumps(dict(mode=env["EBRE_MODE"],exit=result.returncode)))
            result.check_returncode()
            if not standalone:
                env.update(MONGO_URI=f"mongodb://127.0.0.1:{port}/?directConnection=true",
                           GATE_RESULTS_DIR=str(dest/"gate"))
                with (dest/"gate-run.txt").open("xb") as log:
                    gate=subprocess.run(["bun","--no-env-file","--no-install","src/scripts/run-approval-gate.ts"],
                        cwd=app,env=env,stdout=log,stderr=subprocess.STDOUT,timeout=120)
                print("Approval runner exit",gate.returncode)
                (dest/"gate-status.json").write_text(json.dumps(dict(exit=gate.returncode)))
                gate.check_returncode()
        finally:
            if proc.poll() is None:
                proc.terminate()
                proc.wait(timeout=30)
            if not (dest/"status.json").exists() and (Path(work)/"mongo.log").exists():
                (dest/"error.txt").write_text((Path(work)/"mongo.log").read_text()[-1300:])
if __name__=="__main__":
    run(Path(sys.argv[1]).resolve(),"--standalone" in sys.argv,"--multi-process" in sys.argv)
