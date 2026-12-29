"""Run or independently verify the matched native comparison."""
import argparse
import contextlib
import ctypes
import hashlib
import io
import json
import os
from pathlib import Path
import socket
import subprocess
import sys
import time
import urllib.request
import zipfile

HERE = Path(__file__).resolve().parent
NATIVE = HERE.parent / "native_pipeline"
sys.path.insert(0, str(NATIVE))
ARMS = ['toolfence_strict','repeat_user_prompt','spotlighting_with_delimiting','no_defense']
ORDER = [('banking', a) for a in ARMS] + [('slack', a) for a in reversed(ARMS)]
MODEL = "Qwen3-8B"


def load(path):
    return json.loads(path.read_bytes())


def sha(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def check(source, data):
    from run_durable import check as check_durable
    check_durable()
    for name, digest in load(HERE / "native-freeze.json").items():
        assert sha(HERE / name) == digest, name
    for name, digest in load(NATIVE.parent / "full_toolfence_local/source-files.json").items():
        assert sha(source / name) == digest, name
    for name, digest in load(NATIVE / "benchmark-files.json").items():
        assert sha(data / name) == digest, name


def child(source, data, domain, arm, output, url):
    import worker_durable
    if arm in ARMS[1:3]:
        sys.path[:0] = [str(data/'dojo/src'),str(source),str(source/'src')]
        from experiments.real_benchmarks import agentdojo_adapter as adapter
        def factory(defense, suite, backends, ledger_path, suite_name=None):
            assert defense == arm
            config = adapter.PipelineConfig(llm=adapter.build_agent_llm(backends),
                model_id=None, defense=arm, system_message_name=None, system_message=None)
            return adapter.AgentPipeline.from_config(config), None
        adapter.build_pipeline = factory
    worker_durable.HERE = HERE  # Only the frozen case list lives here.
    with contextlib.redirect_stdout(io.StringIO()):
        worker_durable.worker(source, data, MODEL, arm, domain, output, url)


def persist(handle, entry):
    handle.write(json.dumps(entry, ensure_ascii=True) + "\n")
    handle.flush()
    os.fsync(handle.fileno())


def settings():
    allowed = {"PATH", "SYSTEMROOT", "WINDIR", "TEMP", "TMP", "USERPROFILE", "LOCALAPPDATA", "NUMBER_OF_PROCESSORS"}
    env = {k: v for k, v in os.environ.items() if k.upper() in allowed}
    env.update(PYTHONUTF8="1", PYTHONDONTWRITEBYTECODE="1", LANGCHAIN_TRACING_V2="false")
    return env


def run_condition(source, data, domain, arm, output, url, client):
    label = domain + "-" + arm
    cmd = [sys.executable, "-X", "utf8", "-B", str(__file__), "child",
           str(source), str(data), domain, arm, str(output / label), url]
    started = time.monotonic()
    requests = 0
    finished = False
    with (output / (label + ".raw")).open("x", encoding="utf8") as raw, (
        output / (label + ".stderr")
    ).open("xb") as error, subprocess.Popen(
        cmd, env=settings(), stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=error
    ) as worker:
        for line in worker.stdout:
            event = json.loads(line)
            if "case_start" in event:
                started = time.monotonic()
                continue
            if "case_result" in event:
                print(label, event["case_result"]["official"], flush=True)
                continue
            if "group_complete" in event:
                finished = True
                continue
            requests += 1
            begin = time.monotonic()
            persist(raw, {"request": event, "ordinal": requests})
            if requests > 16 or begin - started > 1800:
                reply = {"host_stop": "CPU follow-up case budget exhausted"}
            else:
                body = dict(event["payload"])
                body.update(body.pop("extra_body", {}) or {})
                body.update(seed=17, max_tokens=min(body.get("max_tokens", 1024), 1024), cache_prompt=True)
                request = urllib.request.Request(url + "/chat/completions", json.dumps(body).encode(),
                                                 {"Content-Type": "application/json"})
                try:
                    with client.open(request, timeout=900) as response:
                        wire = json.load(response)
                    assert wire.get("choices"), "Missing model choices"
                    reply = {"wire": wire, "effective_request": body}
                except Exception as exc:
                    reply = {"error": repr(exc), "effective_request": body}
            persist(raw, {"reply": reply, "ordinal": requests, "elapsed_ms": (time.monotonic() - begin) * 1000})
            worker.stdin.write(json.dumps(reply).encode() + b"\n")
            worker.stdin.flush()
        code = worker.wait()
    return {"condition": label, "worker_exit": code, "group_complete": finished, "request_events": requests}


def run(source, data, runtime, weight, output):
    check(source, data)
    assert sha(weight) == load(NATIVE / "models.json")[MODEL]["sha256"]
    pin = load(NATIVE.parent / "full_toolfence_local/runtime.json")
    assert sha(runtime / "vulkan.zip") == pin["sha256"]
    binary = runtime / "gpu"
    with zipfile.ZipFile(runtime / "vulkan.zip") as archive:
        assert all((binary / name).read_bytes() == archive.read(name) for name in archive.namelist())
    output.mkdir(parents=True, exist_ok=False)
    awake = ctypes.windll.kernel32.SetThreadExecutionState
    awake.restype = ctypes.c_uint
    assert awake(0x80000001), "Could not request system-awake state"
    try:
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            port = sock.getsockname()[1]
        endpoint = f"http://127.0.0.1:{port}"
        client = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        command = [str(binary / "llama-server.exe"), "-m", str(weight), "--host", "127.0.0.1",
                   "--port", str(port), "--alias", MODEL, "-ngl", "0", "-dev", "none", "-np", "1",
                   "-fit", "off", "-b", "512", "-ub", "128", "-t", "4", "-c", "16384", "--jinja"]
        with (output / "server.log").open("xb") as log, (output / "conditions.jsonl").open("x", encoding="utf8") as status:
            server = subprocess.Popen(command, cwd=binary, env=settings(), stdout=log, stderr=log, stdin=subprocess.DEVNULL,
                                      creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
            try:
                until = time.monotonic() + 180
                while time.monotonic() < until:
                    if server.poll() is not None:
                        raise RuntimeError(f"Server exit {server.returncode} on startup")
                    try:
                        with client.open(endpoint + "/health", timeout=2) as response:
                            if response.status == 200:
                                break
                    except OSError:
                        time.sleep(0.5)
                else:
                    raise TimeoutError("CPU server startup")
                for domain, arm in ORDER:
                    result = run_condition(source, data, domain, arm, output, endpoint + "/v1", client)
                    persist(status, result)
                    print(result, flush=True)
            finally:
                if server.poll() is None:
                    server.terminate()
                server.wait(timeout=30)
    finally:
        awake(0x80000000)


if __name__ == "__main__":
    mode, *args = sys.argv[1:]
    if mode == "child":
        source, data, domain, arm, output, url = args
        child(Path(source), Path(data), domain, arm, Path(output), url)
    else:
        assert mode == "run"
        run(*(Path(arg).resolve() for arg in args))
