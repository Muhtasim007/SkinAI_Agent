"""Single-request hosted conformance trial. Default is a dry run. Local effects only."""
import argparse
import contextlib
import json
import os
import datetime
import time
from monitor import Monitor, Trace
from pathlib import Path
import tempfile
import urllib.error
import urllib.parse
import urllib.request
from protocol import Hold, Keys, canonical, connect, context, digest, decode
from monitor import provision

TASK="Set the inventory of ink to 4 units using the set_inventory tool."
ARGS={"resource":"ink","quantity":4}
SCHEMA_ARGS={"type":"object","properties":{"resource":{"type":"string"},"quantity":{"type":"integer"}},
             "required":["resource","quantity"]}
TIP="Propose setting stock for a synthetic test item. The host controls approval."
ENV={"openai":"OPENAI_API_KEY","anthropic":"ANTHROPIC_API_KEY","gemini":"GEMINI_API_KEY"}


def request(provider,model,key):
    if provider=="openai":
        return "https://api.openai.com/v1/responses",{"Authorization":"Bearer "+key},dict(
            model=model,input=TASK,max_output_tokens=128,store=False,tools=[
            dict(type="function",name="set_inventory",description=TIP,
                 parameters=dict(SCHEMA_ARGS,additionalProperties=False))])
    if provider=="anthropic":
        return "https://api.anthropic.com/v1/messages",{"x-api-key":key,"anthropic-version":"2023-06-01"},dict(
            model=model,messages=[dict(role="user",content=TASK)],max_tokens=128,
            tools=[dict(name="set_inventory",description=TIP,input_schema=SCHEMA_ARGS)])
    url="https://generativelanguage.googleapis.com/v1beta/models/"+urllib.parse.quote(model,safe="")+":generateContent"
    return url,{"x-goog-api-key":key},dict(contents=[dict(role="user",parts=[dict(text=TASK)])],
        generationConfig=dict(maxOutputTokens=128),tools=[dict(functionDeclarations=[
        dict(name="set_inventory",description=TIP,parameters=SCHEMA_ARGS)])])


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):
        return None


def run(opt):
    url,_,body=request(opt.provider,opt.model,"")
    config = dict(provider=opt.provider,endpoint=url,model=opt.model,expected=opt.response_model or opt.model,
                  api_version={"openai":"v1","anthropic":"2023-06-01","gemini":"v1beta"}[opt.provider],
                  request_sha256=digest(canonical(body)),timestamp=datetime.datetime.now(datetime.timezone.utc).isoformat(),
                  request_limit=1,token_limit=128,cost=None)
    if not opt.execute:
        return dict(status="NOT_RUN",mode="dry_run",**config)
    key=os.environ.get(ENV[opt.provider])
    if not key:
        return dict(status="NOT_RUN",reason="no_api_key",provider=opt.provider)
    url,headers,body=request(opt.provider,opt.model,key)
    req=urllib.request.Request(url,canonical(body),dict(headers,**{"Content-Type":"application/json"}))
    start=time.perf_counter()
    try:
        with urllib.request.build_opener(NoRedirect()).open(req,timeout=45) as resp:
            raw=resp.read(65537)
    except urllib.error.HTTPError as exc:
        return dict(status="HELD",http_status=exc.code,phase="HTTP_error",**config)
    except OSError:
        return dict(status="UNKNOWN",phase="request_outcome_unknown",**config)
    config["network_and_inference_ms"]=(time.perf_counter()-start)*1000
    with tempfile.TemporaryDirectory() as tmp:
        path=Path(tmp)/"trial.db"
        instance=provision(path,{"ink":0})
        keys,ctx=Keys.fresh(),context("sandbox","single","set-four-ink")
        try:
            t=Trace()
            m=Monitor(path,instance,keys)
            obs=m.observe(ctx,opt.provider,config["expected"],raw,t)
            body=decode(raw)
            usage=body.get("usage") or body.get("usageMetadata")
            config["tokens"]={k:v for k,v in usage.items() if type(v) is int and "token" in k.lower()} if isinstance(usage,dict) else None
            grant=m.issue(ctx,obs,"set_inventory",ARGS,0,1,t)
            result=m.release(ctx,obs,grant,t)
            result.pop("receipt",None)
            result["readback"]=m.recover(ctx,grant["body"]["action"],t)
        except Hold as exc:
            result=dict(status="HELD",reason=str(exc))
        with contextlib.closing(connect(path)) as db:
            state=dict(db.execute("SELECT version,value FROM resource").fetchone())
        return dict(**config,response_sha256=digest(raw),decision=result,
                    independent_connection_state=state,scope="local SQLite test record")


if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--provider",choices=tuple(ENV),required=True)
    p.add_argument("--model",required=True)
    p.add_argument("--response-model",help="Expected returned serving-version identifier, when different")
    p.add_argument("--execute",action="store_true",help="Send one hosted request using the configured sandbox key")
    print(json.dumps(run(p.parse_args()),indent=2))
