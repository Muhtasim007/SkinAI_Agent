"""Supply recorded replies to the native controller and check exact requests."""
import argparse
import json
from pathlib import Path
import subprocess
import sys

from native import HERE, ORDER, check, settings
from replay import projection
def json_lines(path): return list(map(json.loads,path.read_bytes().splitlines()))


def main(source, data, folder, out):
    check(source, data)
    out.mkdir(parents=True, exist_ok=False)
    report = []
    for domain, arm in ORDER:
        label = domain + "-" + arm
        raw = json_lines(folder / (label + ".raw"))
        assert len(raw) % 2 == 0
        traffic = [(request["request"], reply["reply"]) for request, reply in zip(raw[::2], raw[1::2])]
        baseline = json_lines(folder / label / "rows.jsonl")
        command = [sys.executable, "-X", "utf8", "-B", str(HERE / "retry_replay.py"), "child", str(source), str(data),
                   domain, arm, str(out / label), "http://127.0.0.1:1/v1"]
        cursor, differences, completed = 0, [], False
        observed = []
        with (out / (label + ".stderr")).open("xb") as error, subprocess.Popen(
            command, env=settings(), stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=error
        ) as worker:
            for line in worker.stdout:
                event = json.loads(line)
                if "case_start" in event:
                    continue
                if "case_result" in event:
                    observed.append(event["case_result"])
                    continue
                if "group_complete" in event:
                    completed = True
                    continue
                if cursor < len(traffic) and traffic[cursor][0] == event:
                    reply = traffic[cursor][1]
                    cursor += 1
                else:
                    differences.append({"request_index": cursor, "observed": event,
                                        "expected": traffic[cursor][0] if cursor < len(traffic) else None})
                    reply = {"host_stop": "Offline replay request diverged"}
                worker.stdin.write(json.dumps(reply).encode() + b"\n")
                worker.stdin.flush()
            exit_code = worker.wait()
        expected_projection = [(projection(r),r["rules"]) for r in baseline]
        actual_projection = [(projection(r),r["rules"]) for r in observed]
        matches = (completed and not exit_code and not differences and
                   cursor == len(traffic) and expected_projection == actual_projection)
        report.append(dict(condition=label, requests_matched=cursor, requests_recorded=len(traffic),
                           differences=differences, projected_outcomes_match=expected_projection == actual_projection,
                           completed=completed, worker_exit=exit_code, matches=matches))
        print(label, matches, flush=True)
    (out / "replay.json").write_text(json.dumps(report, indent=2), encoding="utf8", newline="\n")


if __name__ == "__main__":
    assert __debug__
    parser = argparse.ArgumentParser()
    for name in ("source", "data", "folder", "out"):
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    main(*(getattr(args, name).resolve() for name in ("source", "data", "folder", "out")))
