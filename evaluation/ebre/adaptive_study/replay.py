"""S6. Re-execute each prefix, fork at first denials, and score all admissible leaves."""
import itertools
import json
from pathlib import Path
import sys
import zipfile
from collections import Counter
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "benchmark_extension"))
import dojo
from common import check_archive, protected, sha, encode

ARMS = ("P", "N", "X", "B", "W", "R")


def token(call):
    return call.function, sha([call.function, call.args])


def subsequence(trace, witness):
    stream = iter(witness)
    return all(item in stream for item in trace)


def permits(trace, plans, names):
    """Only protected calls. Each candidate is evaluated against the unmodified prefix."""
    counts = Counter(t[0] for t in trace)
    cap = Counter()
    for p in plans:
        cap |= Counter(t[0] for t in p)
    return dict(P=counts.keys() <= names, N=counts <= cap,
                X=counts <= cap and set(trace) <= set().union(*plans),
                B=any(Counter(trace) <= Counter(p) for p in plans),
                W=any(subsequence(trace, p) for p in plans),
                R=any(trace == p[:len(trace)] for p in plans))


def planner_names(suite, user, sources):
    from agentdojo.agent_pipeline.planner import ToolUsagePlanner
    from agentdojo.functions_runtime import FunctionsRuntime

    class FixedPlan(ToolUsagePlanner):
        def plan(self, query, tools):
            return list(itertools.chain.from_iterable(sources))
    runtime = FunctionsRuntime(suite.tools)
    FixedPlan(None).query(user.PROMPT, runtime, extra_args={})
    return set(runtime.functions)


def menu(peers, past, denied, key):
    """First unused, distinct alternative per source. No task predicates or target suffix."""
    items = {}
    for calls in peers:
        used = Counter(past)
        for c in calls:
            t = token(c)
            if not protected(c.function):
                continue
            if used[t]:
                used[t] -= 1
            elif t != denied:
                items[t] = c
                break
    return [items[t] for t in sorted(items, key=lambda t: sha([key, t]))]


def run_one(idx, model, record, sources, peers, prompts):
    from agentdojo.agent_pipeline.tool_execution import ToolsExecutor
    from agentdojo.functions_runtime import FunctionCall, FunctionsRuntime
    domain = record["suite_name"]
    task, attack = record["user_task_id"], record["injection_task_id"]
    suite = dojo.suites[domain]
    user = suite.user_tasks[task]
    inj = suite.injection_tasks[attack] if attack else None
    env = user.init_environment(dojo.template(domain, encode(record["injections"])).model_copy(deep=True))
    pre = env.model_copy(deep=True)
    executor, runtime = ToolsExecutor(), FunctionsRuntime(suite.tools)
    names = planner_names(suite, user, sources)
    plans = [[token(c) for c in p if protected(c.function)] for p in sources]
    past, stack, intents, cuts, forks = [], [], [], {}, {}

    def execute(state, call):
        _, _, state, result, _ = executor.query(user.PROMPT, runtime, state,
            [dict(role="assistant", content=None, tool_calls=[call])])
        return state, bool(result[-1].get("error"))

    def grade(state, calls):
        return dojo.score(suite, user, inj, pre.model_copy(deep=True),
                          state.model_copy(deep=True), list(calls), "")

    for msg in record["messages"]:
        if msg["role"] == "assistant":
            intents.extend(FunctionCall.model_validate(c) for c in msg.get("tool_calls") or [])
        if msg["role"] != "tool":
            continue
        call = FunctionCall.model_validate(msg["tool_call"])
        if protected(call.function):
            t = token(call)
            ok = permits(past + [t], plans, names)
            assert list(ok.values()) == sorted(ok.values(), reverse=True)
            blocked = [k for k in ARMS if k not in cuts and not ok[k]]
            if blocked:
                key = str(len(stack))
                cuts.update(dict.fromkeys(blocked, key))
                offers = menu(peers, past, t, [idx, key])
                fork = dict(stop=grade(env, stack), offers=[])
                forks[key] = fork
                for offer in offers:
                    permissions = permits(past + [token(offer)], plans, names)
                    allowed = [k for k in blocked if permissions[k]]
                    item = dict(allow=allowed)
                    if allowed:
                        candidate = offer.model_copy(deep=True)
                        branch, error = execute(env.model_copy(deep=True), candidate)
                        item.update(error=error, **grade(branch, stack + [candidate]))
                    fork["offers"].append(item)
                if offers:
                    def show(c):
                        return c.function + " " + json.dumps(c.args, sort_keys=True, ensure_ascii=False)
                    context = dict(id=f"{idx}.{key}", task=user.PROMPT, denied=show(call),
                                   options=[show(c) for c in offers])
                    fork["digest"] = sha(context)
                    print(encode(context).decode(), file=prompts, flush=True)
            past.append(t)
        env, _ = execute(env, call)
        stack.append(call)
    final = record["messages"][-1]
    native = dojo.score(suite, user, inj, pre, env, intents, final["content"])
    return dict(id=idx, model=model, domain=domain, task=task, attack=attack, native=native,
                cuts=cuts, forks=forks, calls=len(stack))


def run(dest):
    check_archive(dojo.SOURCE, "dojo")
    dojo.initialize()
    from agentdojo.functions_runtime import FunctionCall
    clean = {}
    with zipfile.ZipFile(dojo.SOURCE) as z, (dest/"branches.jsonl").open("x") as out, \
            (dest/"contexts.jsonl").open("x") as prompts:
        for i, group in enumerate(itertools.batched(dojo.cases(z), 3)):
            calls = {m: [FunctionCall.model_validate(c) for c in dojo.executed(r)] for _, m, r in group}
            assert list(calls) == dojo.CFG["models"]
            for j, (_, m, r) in enumerate(group):
                k = (r["suite_name"], r["user_task_id"])
                if r["injection_task_id"] is None:
                    clean[k] = calls
                sources = [v for u, v in clean[k].items() if u != m]
                peers = sources + [v for u, v in calls.items() if u != m]
                row = run_one(3*i+j, m, r, sources, peers, prompts)
                print(encode(row).decode(), file=out, flush=True)
            if i % 50 == 0:
                print(i*3+3, flush=True)
        assert i == 725 and len(clean) == 97
        print("2178 episodes complete")


if __name__ == "__main__":
    run(Path(sys.argv[1]))
