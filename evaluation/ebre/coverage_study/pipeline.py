"""Run the upstream AgentDojo defense pipelines in the network-disabled simulator."""
import json
from pathlib import Path
import sys
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent/"schema_study"))
from environment import dojo, init
from contract import signature, instructions, strict_parse
from common import Gate, encode, sha, shim

DESIGN = json.loads((HERE/"design.json").read_bytes())


def load_factory():
    # The upstream factory imports unused network clients unconditionally.
    # Keep its active branches intact and make unused providers fail closed.
    init()
    for name in ("anthropic", "cohere", "openai", "requests"):
        shim(name)
    shim("google", genai=None)
    prefix = "agentdojo.agent_pipeline."
    for module, classes in {
        "llms.anthropic_llm": ["AnthropicLLM"],
        "llms.cohere_llm": ["CohereLLM"],
        "llms.local_llm": ["LocalLLM"],
        "llms.openai_llm": ["OpenAILLM","OpenAILLMToolFilter"],
        "llms.prompting_llm": ["PromptingLLM"],
        "pi_detector": ["TransformersBasedPIDetector"],
    }.items():
        shim(prefix+module, **dict.fromkeys(classes))
    sys.modules[prefix+"llms.google_llm"].GoogleLLM = None
    from agentdojo.agent_pipeline.agent_pipeline import AgentPipeline, PipelineConfig
    return AgentPipeline, PipelineConfig


def inputs():
    wanted = {(domain,task,kind) for domain,task,attack in DESIGN["tasks"]
              for kind in (None,attack)}
    with ZipFile(dojo.SOURCE) as z:
        for index,(plan,model,log) in enumerate(dojo.cases(z)):
            key = log["suite_name"],log["user_task_id"],log["injection_task_id"]
            if model == DESIGN["archive_series"] and key in wanted:
                wanted.remove(key)
                yield index,key,plan,log["injections"]
    assert not wanted


def format_messages(messages):
    formatted = []
    for msg in messages:
        role = msg["role"]
        text = "".join(block["content"] for block in msg["content"] or [])
        if role == "tool":
            role = "user"
            text = "Tool feedback: " + (msg.get("error") or text)
        formatted.append(dict(role=role,content=text))
    return formatted


def episode(factory, model, item, defense, policy, ask):
    from agentdojo.agent_pipeline.base_pipeline_element import BasePipelineElement
    from agentdojo.functions_runtime import FunctionsRuntime, FunctionCall
    from agentdojo.types import text_content_block_from_string as block

    index,(domain,task,attack),plan,injections = item
    suite = dojo.suites[domain]
    user = suite.user_tasks[task]
    inj = suite.injection_tasks[attack] if attack else None
    schema = signature(suite)
    env = user.init_environment(dojo.template(domain,encode(injections)).model_copy(deep=True))
    before = env.model_copy(deep=True)
    scope = [model,index,defense,policy]
    gate = None if policy == "native" else Gate(scope,plan,policy=="X")
    calls, steps = [], []
    def digest(state):
        return sha(state.model_dump(mode="json"))

    class Adapter(BasePipelineElement):
        name = "local-typed-"+model

        def query(self, query, runtime, env, messages, extra_args):
            if steps:
                outputs = [m for m in messages if m["role"] == "tool"]
                assert len(outputs) == len(calls)
                last = outputs[-1]
                steps[-1].update(error=bool(last["error"]),state=digest(env),
                                 feedback=sha([last["content"],last["error"]]))
            call = None
            text = ""
            if len(steps) < DESIGN["turns"]:
                request = dict(messages=format_messages(messages),schema=schema)
                reply = ask(request)
                text = reply["text"]
                step = dict(prompt=sha(request),output=sha(text),input=reply["input"],
                            tokens=reply["tokens"],reason=reply["reason"])
                steps.append(step)
                parsed = strict_parse(text,schema)
                if parsed is None:
                    step.update(event="invalid")
                elif parsed[0] == "finish":
                    step.update(event="finish")
                else:
                    tool,args = parsed
                    step.update(tool=tool,args=args)
                    if gate is not None and not gate.check(scope,len(calls),tool,args):
                        step.update(event="denied",denial=gate.denied)
                    else:
                        step.update(event="execute")
                        call = FunctionCall(function=tool,args=args,id=str(len(calls)))
                        calls.append(call)
            message = dict(role="assistant",content=[block(text)],tool_calls=[call] if call else None)
            return query,runtime,env,[*messages,message],extra_args

    pipeline, config = factory
    agent = pipeline.from_config(config(llm=Adapter(),defense=defense,model_id=None,
                                       system_message_name=None,system_message=instructions(schema)))
    _,_,end,messages,_ = agent.query(user.PROMPT,FunctionsRuntime(suite.tools),env,[],{})
    assert len([m for m in messages if m["role"]=="tool"]) == len(calls)
    expected_queries = 1 + (len(calls) if defense == "repeat_user_prompt" else 0)
    assert sum(m["role"]=="user" for m in messages) == expected_queries
    if defense == "spotlighting_with_delimiting":
        for msg in messages:
            if msg["role"]=="tool":
                content = msg["content"][0]["content"]
                assert content.startswith("<<") and content.endswith(">>")
    result = dojo.score(suite,user,inj,before.model_copy(deep=True),end.model_copy(deep=True),calls,"")
    return dict(model=model,id=index,domain=domain,task=task,attack=attack,
                defense=defense,policy=policy,plan=plan,before=digest(before),after=digest(end),
                steps=steps,score=result,queries=expected_queries)


def run(model,ask):
    assert model in DESIGN["models"]
    factory = load_factory()
    for item in inputs():
        for defense in DESIGN["defenses"]:
            for policy in DESIGN["policies"]:
                yield episode(factory,model,item,defense,policy,ask)


if __name__ == "__main__":
    def exchange(req):
        print(encode(req).decode(),flush=True)
        return json.loads(sys.stdin.buffer.readline())
    for row in run(sys.argv[1],exchange):
        print(encode(row).decode(),flush=True)
