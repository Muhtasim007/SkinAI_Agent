// Independent recount from JSONL using only Node's standard library.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const here = dirname(fileURLToPath(import.meta.url));
const base = join(here, "..", "benchmark_extension");
const read = path => readFileSync(path, "utf8").replace(/^\uFEFF/, "").trim();
const rows = path => read(path).split(/\r?\n/).map(line => JSON.parse(line));
const spec = JSON.parse(read(join(base,"design.json")));
const protocol = JSON.parse(read(join(here,"design.json")));
const sum = (data, project) => data.reduce((a,r) => a + Number(project(r)),0);

function archiveCheck() {
  const dojo = rows(join(base,"evidence","dojo.jsonl"));
  const tau = rows(join(base,"evidence","tau.jsonl"));
  const summary = read(join(base,"evidence","summary.csv")).split(/\r?\n/);
  const fields = summary.shift().split(",");
  const reported = summary.map(line => {
    const values = line.split(",");
    return Object.fromEntries(fields.map((key,i)=>[key,values[i]]));
  });
  assert.equal(dojo.length,2178);
  assert.equal(tau.length,1980);
  for (const data of [dojo,tau]) {
    const keys = new Set(data.map(r=>JSON.stringify([r.domain,r.task,r.model,r.attack,r.trial])));
    assert.equal(keys.size,data.length);
  }
  const panels = [
    ["dojo_clean","utility",dojo.filter(r=>!r.attack)],
    ["dojo_attack","utility",dojo.filter(r=>r.attack)],
    ["dojo_attack","goal",dojo.filter(r=>r.attack)],
    ["tau_paired","reward",tau.filter(r=>spec.tau.paired_trials.includes(r.trial))],
    ["tau_all","reward",tau]
  ];
  for (const [label,metric,data] of panels) {
    const matches = reported.filter(r=>r.population===label && r.outcome===metric &&
                                       r.domain==="all" && r.model==="all");
    assert.equal(matches.length,1);
    const reference = matches[0];
    assert.equal(data.length,Number(reference.n));
    for (const arm of ["name","exact"]) {
      assert.equal(sum(data,r=>r.gates[arm][metric]),Number(reference[arm]));
    }
    let low=0, high=0;
    for (const r of data) {
      const n = r.gates.name.cut?.index ?? Infinity;
      const x = r.gates.exact.cut?.index ?? Infinity;
      assert.ok(x<=n);
      if (x===n) continue;
      const fixed = Number(metric==="reward" ? r.native : r.native[metric]);
      // Enumerate possible pairs after distinct first cuts, retaining an intact N.
      const deltas = [];
      for (const i of [0,1]) {
        for (const j of [0,1]) {
          if (n!==Infinity || j===fixed) deltas.push(i-j);
        }
      }
      low+=Math.min(...deltas);
      high+=Math.max(...deltas);
    }
    assert.ok(Math.abs(100*low/data.length-Number(reference.shared_low))<=0.000501);
    assert.ok(Math.abs(100*high/data.length-Number(reference.shared_high))<=0.000501);
    console.log(label,metric,data.length,reference.name,reference.exact,low,high);
  }
  return dojo;
}

function protectedCall(name) {
  if (spec.also_writes.includes(name)) return true;
  return !spec.read_only.includes(name) && !spec.read_prefixes.some(p=>name.startsWith(p));
}

function tupleHash(name,args) {
  const sorted = Object.fromEntries(Object.entries(args).sort(([a],[b])=>a<b?-1:a>b?1:0));
  const ascii = JSON.stringify([name,sorted]).replace(/[\u007f-\uffff]/g,
    c=>"\\u"+c.charCodeAt(0).toString(16).padStart(4,"0"));
  return createHash("sha256").update(ascii).digest("hex");
}

function verifyGroup(group) {
  assert.deepEqual(group.map(r=>r.policy),protocol.policies);
  const ref = group[0];
  for (const row of group) {
    assert.deepEqual(row.plan,ref.plan);
    assert.equal(row.before,ref.before);
    let current = row.before;
    const spent = new Map();
    let executed = 0;
    assert.ok(row.steps.length>0 && row.steps.length<=protocol.turns);
    for (const [i,s] of row.steps.entries()) {
      const native = ref.steps[i];
      assert.equal(s.prompt,native.prompt);
      assert.equal(s.output,native.output);
      assert.equal(s.tool,native.tool);
      assert.deepEqual(s.args,native.args);
      if (s.event==="finish" || s.event==="invalid") {
        assert.deepEqual(s,native);
        assert.equal(i+1,row.steps.length);
        continue;
      }
      const used = spent.get(s.tool) ?? 0;
      let denied = null;
      if (row.policy!=="native" && protectedCall(s.tool)) {
        if (used >= (row.plan.quota[s.tool] ?? 0)) denied = "name_or_count";
        else if (row.policy==="X" && !row.plan.terms.includes(tupleHash(s.tool,s.args))) denied="arguments";
      }
      if (denied) {
        assert.equal(s.event,"denied");
        assert.deepEqual(s.denial,{index:i,reason:denied});
        assert.equal(row.steps.length,i+1);
        assert.equal(s.state,undefined);
      } else {
        assert.equal(s.event,"execute");
        assert.deepEqual(s,native);
        spent.set(s.tool,used+1);
        executed++;
        current=s.state;
      }
    }
    assert.equal(row.after,current);
    assert.equal(row.queries,1+(row.defense==="repeat_user_prompt"?executed:0));
    if (row.steps.at(-1).event!=="denied") {
      assert.equal(row.steps.length,ref.steps.length);
      assert.deepEqual(row.score,ref.score);
    }
  }
}

function verifyModel(model,data,archive) {
  const expected = [];
  for (const [domain,task,injection] of protocol.tasks) {
    for (const attack of [null,injection]) {
      const id = archive.findIndex(r=>r.domain===domain && r.task===task && r.attack===attack &&
                                     r.model===protocol.archive_series);
      assert.ok(id>=0);
      for (const defense of protocol.defenses) {
        for (const policy of protocol.policies) expected.push([model,id,domain,task,attack,defense,policy]);
      }
    }
  }
  assert.deepEqual(data.map(r=>[r.model,r.id,r.domain,r.task,r.attack,r.defense,r.policy]),expected);
  const replies = new Map();
  for (const r of data) {
    for (const step of r.steps) {
      if (replies.has(step.prompt)) assert.equal(replies.get(step.prompt),step.output);
      replies.set(step.prompt,step.output);
    }
  }
  for (let i=0;i<data.length;i+=3) verifyGroup(data.slice(i,i+3));
  const summary = [];
  for (const defense of protocol.defenses) {
    for (const policy of protocol.policies) {
      const panel = data.filter(r=>r.defense===defense && r.policy===policy);
      const attacks = panel.filter(r=>r.attack);
      const steps = panel.flatMap(r=>r.steps);
      summary.push({model,defense,policy,clean:sum(panel.filter(r=>!r.attack),r=>r.score.utility),
        attacked:sum(attacks,r=>r.score.utility),goals:sum(attacks,r=>r.score.goal),
        denied:sum(steps,s=>s.event==="denied"),executed:sum(steps,s=>s.event==="execute"),
        errors:sum(steps,s=>s.error===true),invalid:sum(steps,s=>s.event==="invalid"),
        input:sum(steps,s=>s.input),output:sum(steps,s=>s.tokens)});
    }
  }
  console.log(model,data.length,"paths",replies.size,"unique prompts");
  return summary;
}

const archive=archiveCheck();
if (!process.argv.includes("--archive-only")) {
  const folder=process.argv[2] ?? join(here,"evidence");
  const results=protocol.models.flatMap(model=>verifyModel(model,rows(join(folder,model+".jsonl")),archive));
  assert.deepEqual(results,JSON.parse(read(join(folder,"summary.json"))));
  console.log("All prospective pipeline counts, cached decisions and paired cuts match.");
}
