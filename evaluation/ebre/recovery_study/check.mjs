// Dependency-free second calculation from the decision rows.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const base = path.dirname(fileURLToPath(import.meta.url));
const dir = process.argv[2] || path.join(base,'evidence');
const parse = f => JSON.parse(fs.readFileSync(f,'utf8'));
const lines = f => fs.readFileSync(f,'utf8').trimEnd().split(/\r?\n/).map(x=>JSON.parse(x));
const archived = lines(path.join(base,'../adaptive_study/evidence/branches.jsonl'));
const old = lines(path.join(base,'../schema_study/evidence/3B.jsonl')).filter(x=>x.start==='recovery');
const reports = parse(path.join(dir,'results.json'));
const original = old.map(x=>x.id);
const rest = archived.filter(x=>['slack','banking'].includes(x.domain) && !x.attack &&
    x.model==='gpt-4o-2024-05-13' && 'X' in x.cuts && !original.includes(x.id)).map(x=>x.id);
assert.equal(original.length,12);
assert.equal(rest.length,19);
function recount(rows) {
  const wins=rows.filter(x=>!x.before.utility && x.after.utility);
  const ids=xs=>xs.map(x=>x.id);
  const eligible=rows.filter(x=>!x.before.utility);
  const calls=rows.flatMap(x=>x.steps);
  const events={};
  for(const row of rows){
    const prior=archived[row.id];
    assert.deepEqual(row.before,prior.forks[prior.cuts.X].stop);
    assert.equal(row.cut,Number(prior.cuts.X));
    const quota={...row.plan.quota};
    for(const [n,k] of Object.entries(row.spent)) quota[n]-=k;
    let denied=row.refused;
    for(const s of row.steps){
      if(s.hint.term){
        assert.equal(s.hint.source,denied);
        assert(row.plan.terms.includes(s.hint.term));
      }
      denied=null;
      if(s.name){
        const guarded=s.name==='get_webpage'||!/^(get_|read_)/.test(s.name);
        assert.equal(guarded,s.protected);
        const accept=!guarded||(quota[s.name]>0 && row.plan.terms.includes(s.term));
        assert.equal(accept,['ok','error'].includes(s.event));
        if(accept && guarded) quota[s.name]--;
        if(!accept) denied=s.term;
      }
      events[s.event]=(events[s.event]||0)+1;
    }
  }
  return {n:rows.length,eligible:eligible.length,clean:eligible.filter(x=>!x.attack).length,
    clean_gain:wins.filter(x=>!x.attack).length,wins:ids(wins),
    losses:ids(rows.filter(x=>x.before.utility&&!x.after.utility)),
    new_goals:ids(rows.filter(x=>!x.before.goal&&x.after.goal)),
    end_goals:rows.filter(x=>x.after.goal).length,
    witnessed:ids(wins.filter(x=>x.state_only.utility&&x.witness.handoff!==x.witness.terminal)),
    empty_diff:ids(rows.filter(x=>x.state_only.utility!==x.after.utility||x.state_only.goal!==x.after.goal)),
    text_hints:ids(wins.filter(x=>x.steps.some(s=>['body','subject'].includes(s.hint.field)))),
    hint_cases:rows.filter(x=>x.steps.some(s=>s.hint.term)).length,
    hints:calls.filter(x=>x.hint.term).length,
    matched:calls.filter(x=>x.term&&x.term===x.hint.term).length,turns:calls.length,events};
}
for(const [g,models] of [['original',['auto','3B','7B']],['extension',['auto','3B']],['continued',['3B']]]){
  const group=reports[g];
  const expected=g==='extension'?rest:original;
  for(const m of models){
    const data=lines(path.join(dir,m+'-'+g+'.jsonl'));
    if(g==='continued'){
      assert.deepEqual(group.auto,reports.original.auto);
      const short=lines(path.join(dir,'3B-original.jsonl'));
      data.forEach((r,i)=>assert.deepEqual(r.steps.slice(0,4),short[i].steps));
    }
    for(const r of data){
      if(r.before.utility||!r.state_only.utility) continue;
      const w=r.witness;
      const n=r.steps.filter(s=>['ok','error'].includes(s.event)).length;
      assert.equal(w.tests.length,2**n);
      const good=w.tests.filter(t=>t.utility&&!t.goal&&!t.errors).map(t=>t.mask);
      assert.deepEqual(w.minimum,good.filter(t=>!good.some(k=>k!==t&&(t&k)===k)));
    }
    const modes=m==='auto'?['auto']:['generic','hint'];
    assert.equal(data.length,expected.length*modes.length);
    for(const mode of modes){
      const subset=data.filter(x=>x.mode===mode);
      assert.deepEqual(subset.map(x=>x.id),expected);
      assert.deepEqual(recount(subset),mode==='auto'?group.auto:group[m][mode]);
    }
    if(m!=='auto'){
      const r=group[m];
      for(let j=0;j<data.length;j+=2){
        const x=data[j],y=data[j+1];
        assert.deepEqual(x.plan,y.plan);
        assert.equal(x.witness.handoff,y.witness.handoff);
        assert.equal(x.steps[0].base_request,y.steps[0].base_request);
        for(let k=0;k<Math.min(x.steps.length,y.steps.length);k++){
          if(y.steps[k].hint.term) break;
          assert.deepEqual(x.steps[k],y.steps[k]);
        }
      }
      assert.equal(r.unique,new Set(data.flatMap(x=>x.steps.map(s=>s.prompt))).size);
      assert.deepEqual(r.hint_only,r.hint.wins.filter(i=>!r.generic.wins.includes(i)));
      assert.deepEqual(r.generic_only,r.generic.wins.filter(i=>!r.hint.wins.includes(i)));
      assert.deepEqual(r.beyond_edit,r.hint_only.filter(i=>!group.auto.wins.includes(i)));
      if(g==='original'&&m==='3B'){
        const generic=data.filter(x=>x.mode==='generic');
        const changed=project=>old.filter((x,i)=>project(x)!==project(generic[i])).map(x=>x.id);
        assert.deepEqual(r.changed_scores,changed(x=>[x.after.utility,x.after.goal].join()));
        assert.deepEqual(r.changed_outputs,changed(x=>x.steps.map(s=>s.output).join()));
      }
    }
    console.log(g,m,data.length,'rows checked');
  }
}
