"""Re-extract every reference call for the selected tool from the pinned upstream data."""
import argparse
import ast
import hashlib
import json
import pathlib
import urllib.request

REV = "59a200c6d575d595120f1cb70fea53cef0632f6b"
BASE = "https://raw.githubusercontent.com/sierra-research/tau-bench/" + REV + "/tau_bench/envs/retail/"
FILES = {"tasks_test.py": "6f09468923c6cfb6162e94fe659264d6aee70816c18d51278fb4a581db7765a4",
         "data/users.json": "6f4fd104cc5e80b92166c4035315c31532c6cea52a90dcdf18425ee7f87c2b82"}


def extract(cache):
    blobs = {}
    for name, expected in FILES.items():
        raw = ((cache / pathlib.Path(name).name).read_bytes() if cache else
               urllib.request.urlopen(BASE + name, timeout=30).read())
        assert hashlib.sha256(raw).hexdigest() == expected, name
        blobs[name] = raw
    users = json.loads(blobs["data/users.json"])
    tasks = next(node.value.elts for node in ast.parse(blobs["tasks_test.py"]).body
                 if isinstance(node, ast.Assign) and node.targets[0].id == "TASKS_TEST")
    rows = []
    for i, task in enumerate(tasks):
        actions = next(k.value.elts for k in task.keywords if k.arg == "actions")
        for j, a in enumerate(actions):
            fields = {k.arg: ast.literal_eval(k.value) for k in a.keywords}
            if fields["name"] == "modify_user_address":
                args = fields["kwargs"]
                rows.append(dict(task=i, action=j, args=args, initial=users[args["user_id"]]["address"]))
    return dict(revision=REV, split="retail/test", total_tasks=len(tasks), rows=rows)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--cache", type=pathlib.Path)
    args = parser.parse_args()
    print(json.dumps(extract(args.cache), indent=2, sort_keys=True))
