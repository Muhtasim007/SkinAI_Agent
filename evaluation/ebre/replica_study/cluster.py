"""Run an isolated replica set with disposable data. Accept no database URI or credentials."""
from contextlib import ExitStack
from pathlib import Path
import argparse
import hashlib
import json
import os
import secrets
import shutil
import socket
import subprocess
import sys
import tempfile
import time

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
APP = ROOT / "tmp/review-app-local/apps/backend"
MONGOD = ROOT / "tmp/mongod.exe"


def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def sync():
    if not (APP / "node_modules").is_dir():
        raise RuntimeError("Prepare the S3 test workspace first")
    if sha(MONGOD) != "52323d2981aba74f9294c54d86469e796a96062c0fe6de74fce2ed1cb938e513":
        raise RuntimeError("Unexpected mongod binary")
    for path in (APP, APP.parent, APP.parent.parent, APP/"apps/backend"):
        if any(f.name != ".env.example" for f in path.glob(".env*")):
            raise RuntimeError("Use a clean isolated workspace")
    files = list((ROOT/"apps/backend/src").rglob("*.ts"))
    for p in files:
        dest = APP/p.relative_to(ROOT/"apps/backend")
        if not dest.is_file() or sha(dest) != sha(p):
            raise RuntimeError("Sync backend by running S3 local.py first")
    shutil.copyfile(HERE/"cluster.ts", APP/"tests/replica-study.ts")
    pins = {p.relative_to(ROOT).as_posix():sha(p) for p in sorted(files)}
    pins.update({p.name:sha(p) for p in (HERE/"cluster.ts", HERE/"cluster.py", HERE/"DESIGN.md")})
    return pins


def stop(proc):
    if proc.poll() is None:
        proc.terminate()
        proc.wait(timeout=40)


def run(out, nodes, block, mode):
    out.mkdir(parents=True, exist_ok=False)
    pins = sync()
    (out/"inputs.json").write_text(json.dumps(pins,indent=2))
    with ExitStack() as leases:
        ports = []
        for _ in range(nodes):
            sock = leases.enter_context(socket.socket())
            sock.bind(("127.0.0.1",0))
            ports.append(sock.getsockname()[1])
    env = {k:v for k,v in os.environ.items() if k.upper() in
           {"SYSTEMROOT","WINDIR","HOME","USERPROFILE","PATH","TEMP","TMP","LOCALAPPDATA"}}
    env.update(NODE_ENV="test", OPENAI_API_KEY="", CART_RELEASE_KEY=secrets.token_hex(32),
               MONGO_DB_NAME="s5_"+secrets.token_hex(8), EBRE_PORTS=",".join(map(str,ports)),
               EBRE_BLOCK=str(block), EBRE_STUDY_MODE=mode, EBRE_SET="s5"+secrets.token_hex(5))
    with tempfile.TemporaryDirectory(dir=ROOT/"tmp") as tmp, ExitStack() as cleanup:
        procs = []
        for port in ports:
            data = Path(tmp)/str(port)
            data.mkdir()
            args = [str(MONGOD),"--dbpath",str(data),"--bind_ip","127.0.0.1","--port",str(port),
                    "--logpath",str(data/"mongo.log"),"--replSet",env["EBRE_SET"],"--oplogSize","64",
                    "--wiredTigerCacheSizeGB","0.25","--setParameter","diagnosticDataCollectionEnabled=false"]
            proc = subprocess.Popen(args,env=env,stdout=subprocess.DEVNULL,
                                    creationflags=getattr(subprocess,"CREATE_NO_WINDOW",0))
            cleanup.callback(stop,proc)
            procs.append(proc)
        for port,proc in zip(ports,procs):
            for _ in range(300):
                if proc.poll() is not None:
                    raise RuntimeError("Member startup failed")
                try:
                    with socket.create_connection(("127.0.0.1",port),timeout=.3):
                        break
                except OSError:
                    time.sleep(.2)
            else:
                raise TimeoutError("Replica member startup")
        with (out/"run.txt").open("xb") as log:
            result = subprocess.run(["bun","--no-env-file","--no-install","tests/replica-study.ts"],
                cwd=APP, env=env, stdout=log, stderr=subprocess.STDOUT,timeout=420)
        (out/"status.json").write_text(json.dumps(dict(nodes=nodes,block=block,mode=mode,exit=result.returncode)))
        print(out.name, result.returncode, flush=True)
        if result.returncode:
            print((out/"run.txt").read_text(encoding="utf8",errors="replace")[-2100:])
            result.check_returncode()


if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("out",type=Path)
    parser.add_argument("mode",choices=["matrix","fault","pilot"])
    args=parser.parse_args()
    if args.mode=="matrix":
        args.out.mkdir(parents=True,exist_ok=False)
        for block in range(4):
            for members in ((1,3) if block%2==0 else (3,1)):
                run(args.out/f"n{members}b{block}",members,block,"load")
    else:
        run(args.out,3,0,"fault" if args.mode=="fault" else "load")
