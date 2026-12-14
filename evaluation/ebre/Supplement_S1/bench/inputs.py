"""Construct offline native-shaped test envelopes. These are not API responses."""
import json
from protocol import canonical


def wire(provider, name, args, rid="response-1", model="test-model", extra=None):
    if provider == "openai":
        obj = dict(id=rid, model=model, status="completed", output=[
            dict(type="function_call", status="completed", call_id="c1", name=name,
                 arguments=json.dumps(args))])
    elif provider == "anthropic":
        obj = dict(id=rid, model=model, type="message", role="assistant", stop_reason="tool_use",
                   content=[dict(type="tool_use", id="c1", name=name, input=args)])
    elif provider == "gemini":
        obj = dict(responseId=rid, modelVersion=model, candidates=[dict(finishReason="STOP",
                   content=dict(role="model", parts=[dict(functionCall=dict(name=name, args=args))]))])
    else:
        raise ValueError(provider)
    obj.update(extra or {})
    return canonical(obj)
