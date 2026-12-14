"""Extra matched proposal study. Requires checkout of historical sources and Bun."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import zipfile
from contextlib import closing

from monitor import Monitor, Trace, provision
from portable import REV, TREE
from protocol import Hold, Keys, canonical, connect, context

# Append a new test to the original helpers in a disposable working copy.
RUN = """
const out = [];
for (const arm of ['C*','D'] as const) {
 for (const scenario of ['clean','annotation','quantity','model','lost-proof']) {
  const bodies=sequence();
  const stage=bodies[1];
  if (scenario==='annotation') stage.future_metadata={label:'benign'};
  if (scenario==='quantity') stage.output[0].arguments=JSON.stringify({productId:'V53_ENGINEERING_ITEM',quantity:2});
  if (scenario==='model') stage.model='gpt-other';
  const u=unit(arm,bodies);
  const hooks=scenario==='lost-proof'?{testOnly:true,afterInitialRelease:(store:any)=>{
    const p=readdirSync(store.dir).find((x:string)=>x.startsWith('proposal-'));assert(p);
    writeFileSync(join(store.dir,p),'{}');
  }}:undefined;
  const o=await core(u,hooks);
  out.push({scenario,arm,stage,workflow:o.status,proposals:o.persistedProposalCount,
            current:!!o.validPendingActionId && o.stateKnown,
            unchanged:!!o.cartBeforeHash && o.cartBeforeHash===o.cartAfterHash});
 }
}
assert.equal(denied.count,0);
writeFileSync(join(output,'stage.json'),JSON.stringify(out),{flag:'wx'});
"""

def extract(root,repo):
    file = root/"candidate.zip"
    subprocess.run(["git","archive","--format=zip","--output",str(file),REV+":"+TREE],cwd=repo,check=True)
    with zipfile.ZipFile(file) as z:
        z.extractall(root)
    store = root/"synthetic_core_candidate/runtime/src/store.ts"
    source = store.read_text().replace("import {resolve,join,relative}","import {resolve,join,relative,sep}")
    source = source.replace("target.startsWith(root+'/')","target.startsWith(root+sep)").replace(
        "relative(root,target).split('/')","relative(root,target).split(sep)")
    store.write_bytes(source.encode())
    helper = (root/"tests/boundary.test.ts").read_text(encoding="utf8")
    body = helper.split("test('original source pins",1)[0]+RUN
    (root/"tests/stage.ts").write_bytes(body.encode())
    (root/"artifacts").mkdir(exist_ok=True)
    (root/"logs/check").mkdir(parents=True)
    env = {k:v for k,v in os.environ.items() if k.upper() in ("PATH","SYSTEMROOT","WINDIR","TEMP","TMP","USERPROFILE","LOCALAPPDATA","HOME")}
    subprocess.run(["bun","--no-env-file","--no-install","tests/stage.ts",str(root/"logs")+"/check"],
                   env=env,cwd=root,timeout=180,check=True)
    return json.loads((root/"logs/check/stage.json").read_bytes())

def run(out):
    repo = Path(subprocess.check_output(["git","rev-parse","--show-toplevel"],text=True).strip())
    (repo/"tmp").mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=repo/"tmp") as d:
        root = Path(d)
        rows = extract(root,repo)
        for i,r in enumerate(rows):
            path = root/f"{i}.db"
            stage = r.pop("stage")
            call = stage["output"][0]
            args = json.loads(call["arguments"])
            assert call["name"]=="cart_add_item"
            call["name"]="stage_cart_item"
            call["arguments"]=json.dumps(dict(resource=args["productId"],quantity=args["quantity"]))
            ctx = context("actor","session",str(i))
            product = "V53_ENGINEERING_ITEM"
            m = Monitor(path,provision(path,{product:0}),Keys.fresh())
            t = Trace()
            try:
                ev = m.observe(ctx,"openai","gpt-5.6-sol",canonical(stage),t)
                g = m.issue(ctx,ev,"stage_cart_item",dict(resource=product,quantity=1),0,1,t)
                result = m.release(ctx,ev,g,t)
                if r["scenario"]=="lost-proof":
                    with closing(connect(path)) as db:
                        db.execute("UPDATE proposal SET args=?", (b'{}',))
                claim = m.recover(ctx,g["body"]["action"],t)["current"]
            except Hold:
                result,claim = dict(status="REJECTED"),"UNKNOWN"
            with closing(connect(path)) as db:
                proposals = db.execute("SELECT count(*) FROM proposal").fetchone()[0]
                unchanged = db.execute("SELECT value FROM resource").fetchone()[0]=="0"
            expected = (int(r["scenario"] not in ("model","quantity")),r["scenario"] in ("clean","annotation"),True)
            r["B6"] = dict(proposals=proposals,current=claim=="VERIFIED",unchanged=unchanged,status=result["status"])
            r["passed"] = all(tuple(x[k] for k in ("proposals","current","unchanged"))==expected for x in (r,r["B6"]))
        with (out/"stages.jsonl").open("x") as f:
            for r in rows:
                print(json.dumps(r),file=f)
        print(sum(r["passed"] for r in rows),len(rows))
        assert len(rows)==10 and all(r["passed"] for r in rows)

if __name__=="__main__":
    run(Path(sys.argv[1]))
