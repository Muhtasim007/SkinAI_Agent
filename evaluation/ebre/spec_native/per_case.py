from native import HERE, sys, time, subprocess, settings, json, persist, urllib

def run_condition(source, data, domain, arm, output, url, client):
    label = domain + "-" + arm
    cmd = [sys.executable, "-X", "utf8", "-B", str(HERE/'native.py'), "child",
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
                first = requests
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
            if requests - first > 16 or begin - started > 1800:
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
