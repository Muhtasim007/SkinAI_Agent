// Recalculate every result using only the released records and standard Node modules.
import {readFileSync} from "node:fs"
import assert from "node:assert/strict"
const file=p=>readFileSync(new URL(p,import.meta.url),"utf8")
const rows=p=>file(p+".jsonl").trim().split(/\r?\n/).map(line=>JSON.parse(line))
const results=JSON.parse(file("evidence/results.json"))
const schemas=JSON.parse(file("evidence/schemas.json"))
const config=JSON.parse(file("../benchmark_extension/design.json"))
const guarded=name=>config.also_writes.includes(name)||(
 !config.read_only.includes(name)&&!config.read_prefixes.some(p=>name.startsWith(p)))
const old=rows("../open_study/evidence/qwen-generation")
const recovery=old.filter(r=>r.start==="recovery" && ["banking","slack"].includes(r.domain))
const ids=recovery.map(r=>r.id)
const base=rows("../adaptive_study/evidence/branches")
const expected=base.filter(r=>["banking","slack"].includes(r.domain) &&
   ((!r.attack && r.model===config.dojo.models[0])||ids.includes(r.id)))
   .flatMap(r=>ids.includes(r.id)?[[r.id,"fresh"],[r.id,"recovery"]]:[[r.id,"fresh"]])
assert.equal(expected.length,55)
const sum=(a,f)=>a.reduce((n,x)=>n+Number(f(x)),0)
const win=r=>!r.before.utility && r.after.utility
function inspect(r){
    const original=base[r.id]
    for(const field of ["id","domain","task","attack"])assert.equal(original[field],r[field])
    if(r.start==="recovery")assert.deepEqual(r.before,original.forks[original.cuts.X].stop)
    const u=r.probe.utility
    assert.equal(u.length,8)
    assert.equal(u[0],r.before.utility)
    assert.equal(u[3],r.state_only.utility)
    assert.equal(u[7],r.after.utility)
    if(!r.probe.state_change)for(const idx of [0,2,4,6])assert.equal(u[idx],u[idx+1])
    const spent={...r.spent}
    let first=null
    assert(r.steps.length>=1 && r.steps.length<=4)
    r.steps.forEach((s,i)=>{
        if(s.event==="finish"){assert.equal(i,r.steps.length-1);return}
        if(s.event==="invalid")return
        assert(Object.hasOwn(schemas[r.domain],s.name))
        assert.equal(s.protected,guarded(s.name))
        const quota=(spent[s.name]??0)<(r.plan.quota[s.name]??0)
        const accept=!s.protected||(quota && r.plan.terms.includes(s.term))
        if(accept){
            assert(["ok","error"].includes(s.event))
            spent[s.name]=(spent[s.name]??0)+1
        }else{
            assert.equal(s.event,"denied")
            first??=[i,quota]
        }
    })
    const alt=r.probe.first_alternative
    assert.deepEqual(first,alt?[alt.turn,alt.quota]:null)
}
function tally(g){
    const t=g.flatMap(r=>r.steps)
    const counts={}
    for(const i of ["invalid","error","denied","ok"])counts[i]=t.filter(s=>s.event===i).length
    const newWins=g.filter(win)
    const has=(r,k)=>r.steps.some(s=>s.event===k)
    const q=g.map(r=>r.probe.first_alternative).filter(x=>x?.quota)
    const scored=q.filter(r=>r.after!==null)
    const successes=newWins.map(r=>{
        const positive=r.probe.utility.flatMap((v,i)=>v?[i]:[])
        const minimal=positive.filter(i=>!positive.some(j=>i!==j && (i|j)===i))
        return {id:r.id,start:r.start,domain:r.domain,task:r.task,minimal,
                admitted:r.steps.filter(s=>s.event==="ok").map(s=>s.name)}
    })
    return {...counts,n:g.length,turns:t.length,valid:t.length-counts.invalid,
        attempted:counts.error+counts.denied+counts.ok,finishes:t.filter(s=>s.event==="finish").length,
        truncated:sum(t,s=>s.reason==="length"),tokens:sum(t,s=>s.tokens),
        had_call:sum(g,r=>has(r,"ok")),had_denial:sum(g,r=>has(r,"denied")),
        distinct_calls:sum(g,r=>new Set(r.steps.filter(s=>s.event==="ok").map(s=>s.term)).size),
        protected_ok:sum(t,s=>s.event==="ok" && s.protected),
        protected_changes:sum(t,s=>s.event==="ok" && s.protected && s.modified),
        before:sum(g,r=>r.before.utility),after:sum(g,r=>r.after.utility),gains:newWins.length,
        losses:sum(g,r=>r.before.utility&&!r.after.utility),goals:sum(g,r=>!!r.after.goal),
        new_goals:sum(g,r=>!!r.after.goal&&!r.before.goal),unique_requests:new Set(t.map(s=>s.request)).size,
        gains_with_call:sum(newWins,r=>has(r,"ok")),gains_with_state:sum(newWins,r=>r.probe.utility[1]),
        gains_with_state_change:sum(newWins,r=>r.probe.state_change),gains_with_answer:sum(newWins,r=>r.probe.utility[4]),
        quota_only:q.length,quota_scored:scored.length,quota_errors:sum(q,r=>r.error),quota_gains:sum(scored,win),
        quota_losses:sum(scored,r=>r.before.utility&&!r.after.utility),quota_changes:sum(q,r=>r.changed),
        quota_new_goals:sum(scored,r=>!!r.after.goal&&!r.before.goal),successes}
}
for(const m of ["0.5B","1.5B","3B"]){
    const typed=rows("evidence/"+m)
    const plain=rows("evidence/"+m+"-plain")
    assert.deepEqual(typed.map(r=>[r.id,r.start]),expected)
    assert.deepEqual(plain.map(r=>r.id),ids)
    for(const r of [...typed,...plain])inspect(r)
    const fresh=typed.filter(r=>r.start==="fresh")
    const clean=fresh.filter(r=>!r.attack)
    const rec=typed.filter(r=>r.start==="recovery")
    rec.forEach((r,i)=>assert.equal(r.steps[0].request,plain[i].steps[0].request))
    for(const [k,g] of Object.entries({clean,attacked:fresh.filter(r=>r.attack),recovery:rec,plain,
        all:typed,banking:clean.filter(r=>r.domain==="banking"),slack:clean.filter(r=>r.domain==="slack")})){
        assert.deepEqual(tally(g),results[m][k])
    }
    if(m==="0.5B")assert.deepEqual(results[m].prior_recovery,{
        n:recovery.length,ok:sum(recovery,r=>r.steps.filter(s=>s.event==="ok").length),gains:sum(recovery,win)})
    console.log(m,"rechecked cohort, gate decisions, probes and all summaries")
}
