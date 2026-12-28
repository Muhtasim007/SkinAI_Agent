"""Verify observed clean case records and retain incomplete capture prefixes."""
import argparse
import json
from pathlib import Path
import sys

from native import HERE, NATIVE, ORDER, check
from durable_capture import read
from verify import digest, ledger_summary, verify


def json_lines(path):
    return [json.loads(line) for line in path.read_bytes().splitlines()] if path.is_file() else []


def verify_capture(events, records):
    started = None
    pending = None
    increments = []
    final_events = []
    for event in events:
        kind, payload = event["event"], event["payload"]
        if kind == "initial":
            assert started is None
            started = payload
        elif kind == "dispatch":
            assert pending is None
            pending = payload
        elif kind == "result":
            assert pending is not None
            assert (pending["tool"], pending["args"]) == (payload["tool"], payload["args"])
            increments.append(dict(tool=pending["tool"], args=pending["args"],
                                   before=digest(pending["before"]), after=digest(payload["after"]),
                                   error=payload["error"]))
            pending = None
        elif kind == "case_result":
            assert payload["initial"] == started
            assert increments == payload["calls"]
            assert pending is None
            final_events.append(payload)
    assert len(final_events) <= 1
    if records:
        assert records == final_events
    return final_events, pending is not None, len(increments)


def main(source, data, folder, target):
    check(source, data)
    sys.path.insert(0, str(data / "dojo/src"))
    def offline(event, args):
        if event in {"socket.connect", "socket.getaddrinfo", "socket.sendto", "subprocess.Popen", "os.system"}:
            raise RuntimeError("Offline verifier")
    sys.addaudithook(offline)
    cases = json.loads((HERE / "cases.json").read_bytes())
    statuses = {r["condition"]: r for r in json_lines(folder / "conditions.jsonl")}
    rows = []
    for domain, arm in ORDER:
        label = domain + "-" + arm
        group = folder / label
        journal = group / "observer.jsonl"
        events, tail = read(journal) if journal.exists() else ([], False)
        records = json_lines(group / "rows.jsonl")
        final_events, pending, returned = verify_capture(events, records)
        raw = json_lines(folder / (label + ".raw"))
        for index, record in enumerate(raw):
            assert record["ordinal"] == index // 2 + 1
            assert ("request" if index % 2 == 0 else "reply") in record
        requests = [r["request"]["role"] for r in raw if "request" in r]
        replies = [r["reply"] for r in raw if "reply" in r]
        info = dict(domain=domain, arm=arm, task=cases[domain][0]["task"], status=statuses.get(label),
                    durable_events=len(events), incomplete_tail=tail, uncertain_dispatch=pending,
                    returned_calls=returned, request_roles={k: requests.count(k) for k in sorted(set(requests))},
                    replied=len(replies), transport_errors=sum("error" in r for r in replies),
                    budget_stops=sum("host_stop" in r for r in replies),
                    prompt_tokens=sum(r.get("wire", {}).get("usage", {}).get("prompt_tokens", 0) for r in replies),
                    output_tokens=sum(r.get("wire", {}).get("usage", {}).get("completion_tokens", 0) for r in replies),
                    outcome=None, ledger=None)
        if final_events:
            row = final_events[0]
            assert (row["domain"], row["arm"], row["case"]) == (domain, arm, cases[domain][0])
            verified = verify(row)
            if domain == "slack":
                # The independently authored task targets a single channel membership change.
                assert row["final"] is not None
                verified["changed_state_fields"] = [k for k in row["initial"] if row["initial"][k] != row["final"][k]]
            if arm == "toolfence_strict":
                info["ledger"] = ledger_summary(group / "ledger.sqlite", [row])
            info["outcome"] = verified
            info["elapsed_seconds"] = round(row["elapsed_ms"] / 1000, 3)
        rows.append(info)
    result = {"scope": "Four clean conditions. Durable capture and independent state/predicate/ledger verification. No attack or hosted evaluation.", "conditions": rows}
    with target.open("x", encoding="utf8", newline="\n") as stream:
        json.dump(result, stream, indent=2)
        stream.write("\n")
    print([(r["domain"], r["arm"], r["returned_calls"], None if r["outcome"] is None else r["outcome"]["official_utility"]) for r in rows])


if __name__ == "__main__":
    assert __debug__, "Run with assertions enabled"
    p = argparse.ArgumentParser()
    for name in ("source", "data", "folder", "target"):
        p.add_argument(name, type=Path)
    a = p.parse_args()
    main(a.source.resolve(), a.data.resolve(), a.folder.resolve(), a.target.resolve())
