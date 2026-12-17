"""Use a new local single-node MongoDB and the same isolated backend as S3."""
import os
from pathlib import Path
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


def profile(log, block):
    if not (APP / "node_modules").is_dir():
        raise RuntimeError("Prepare the isolated dependency tree per Supplement S3 first")
    for path in [APP, APP.parent, APP.parent.parent]:
        if any(f.name != ".env.example" for f in path.glob(".env*")):
            raise RuntimeError("Use a clean workspace")
    for src in (ROOT / "apps/backend/src").rglob("*.ts"):
        dest = APP / src.relative_to(ROOT / "apps/backend")
        if not dest.is_file() or src.read_bytes() != dest.read_bytes():
            raise RuntimeError(f"Run S3 local.py first to sync {src.name}")
    test = APP / "tests/reviewer-profile.ts"
    shutil.copyfile(HERE / "profile.ts", test)
    env = {k: v for k, v in os.environ.items() if k.upper() in
           {"PATH", "SYSTEMROOT", "USERPROFILE", "HOME", "WINDIR", "TEMP", "TMP", "LOCALAPPDATA"}}
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    env.update(NODE_ENV="test", OPENAI_API_KEY="", CART_RELEASE_KEY=secrets.token_hex(32),
               EBRE_PORT=str(port), EBRE_BLOCK=str(block), MONGO_DB_NAME="profile_" + secrets.token_hex(8))
    with tempfile.TemporaryDirectory(dir=ROOT / "tmp") as directory:
        args = [str(ROOT / "tmp/mongod.exe"), "--bind_ip", "127.0.0.1", "--port", str(port),
                "--dbpath", directory, "--logpath", str(Path(directory) / "db.log"),
                "--replSet", "profile", "--oplogSize", "64", "--wiredTigerCacheSizeGB", "0.25",
                "--setParameter", "diagnosticDataCollectionEnabled=false"]
        proc = subprocess.Popen(args, env=env, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        try:
            for _ in range(200):
                if proc.poll() is not None:
                    raise RuntimeError("MongoDB failed to start")
                try:
                    with socket.create_connection(("127.0.0.1", port), timeout=.3):
                        break
                except OSError:
                    time.sleep(.2)
            else:
                raise TimeoutError("MongoDB startup timed out")
            subprocess.run(["bun", "--no-env-file", "--no-install", str(test)],
                           cwd=APP, env=env, stdout=log, stderr=subprocess.STDOUT, check=True, timeout=300)
        finally:
            if proc.poll() is None:
                proc.terminate()
                proc.wait(timeout=30)


if __name__ == "__main__":
    with Path(sys.argv[1]).open("xb") as stream:
        for block in range(4):
            profile(stream, block)
            print("Completed block", block, flush=True)
