"""Build editable tables, the interval figure and the paper from release evidence."""
import csv
import json
import sys
from pathlib import Path
from xml.sax.saxutils import escape
from reportlab.graphics import renderSVG
from reportlab.graphics.shapes import Drawing, Line, String, Circle
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Table, TableStyle, Spacer, PageBreak

HERE = Path(__file__).resolve().parent
BASE = HERE.parent
sys.path.insert(0,str(BASE))
from pipeline_study.analyze import manuscript_rows, summarize
PDF = BASE.parents[1]/"output/pdf/EBRE-supervisor-revision.pdf"
BLUE = colors.HexColor("#154a65")
GREEN = colors.HexColor("#007569")


def table(head, rows):
    lines = [head, ["---"] * len(head), *rows]
    return "\n".join("| " + " | ".join(map(str,row)) + " |" for row in lines)


def figure(measures):
    d = Drawing(480,144)
    def x(v):
        return 288 + 5.0*v
    for v in range(-30,31,10):
        d.add(Line(x(v),18,x(v),136,strokeColor=colors.lightgrey))
        d.add(String(x(v),4,str(v),fontSize=8,textAnchor="middle"))
    for i,(name,r) in enumerate(measures):
        y = 124-i*30
        d.add(String(0,y-3,name,fontSize=9))
        lo,hi = map(float,(r["shared_low"],r["shared_high"]))
        d.add(Line(x(lo),y,x(hi),y,strokeWidth=3,strokeColor=GREEN))
        d.add(Circle(x(float(r["delta_pp"])),y,4,fillColor=BLUE,strokeColor=colors.white))
    return d


def build():
    with (BASE/"benchmark_extension/evidence/summary.csv").open() as f:
        source = {(r["population"],r["outcome"]):r for r in csv.DictReader(f)
                  if r["model"] == r["domain"] == "all"}
    measures = [(label,source[key]) for label,key in [
        ("Clean utility",("dojo_clean","utility")),("Attacked utility",("dojo_attack","utility")),
        ("Injection goal",("dojo_attack","goal")),("Retail/airline reward",("tau_paired","reward"))]]
    t1 = table(["Endpoint","Records","N","X"],[[n,r["n"],r["name"],r["exact"]] for n,r in measures])
    rc = json.loads((HERE/"evidence/rc1.json").read_bytes())
    t2 = table(["Model and panel","Eligible","Generic","Assisted","Script"],[
        [r["model"]+" "+r["panel"],r["eligible"],
         *[sum(t[k] for t in r["tasks"]) for k in ["generic","hint","auto"]]] for r in rc])
    chart = figure(measures)
    (HERE/"policy-intervals.svg").write_bytes(renderSVG.drawToString(chart).encode("utf8"))
    md = (HERE/"paper.md.in").read_text(encoding="utf8").replace("{{archive}}",t1).replace("{{recovery}}",t2)
    evidence = BASE/"pipeline_study/evidence"
    prospective = summarize(evidence)
    assert prospective == json.loads((evidence/"summary.json").read_bytes())
    comparison = table(["Local pipeline","Native","N","X"],manuscript_rows(prospective))
    md = md.replace("{{pipelines}}",comparison)
    import importlib.util
    coverage = BASE/'coverage_study'
    spec = importlib.util.spec_from_file_location('coverage_analysis',coverage/'analyze.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    extension = module.summarize(coverage/'evidence')
    assert extension == json.loads((coverage/'evidence/summary.json').read_bytes())
    md = md.replace('{{coverage}}',table(['Local pipeline','Native','N','X'],module.manuscript_rows(extension)))
    family=BASE/'family_study'
    spec=importlib.util.spec_from_file_location('family_analysis',family/'analyze.py')
    module=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    extension=module.summarize(family/'evidence')
    assert extension==json.loads((family/'evidence/summary.json').read_bytes())
    md=md.replace('{{family}}',table(['Local pipeline','Native','N','X'],module.manuscript_rows(extension)))
    ca=[json.loads(p.read_bytes()) for p in sorted((BASE/'authorization_study/evidence').glob('*.json'))]
    assert len(ca)==5 and sum(r['rows'] for r in ca)==180 and all(not r['differences'] for r in ca)
    audit=BASE/'final_audit'
    diagnosis=json.loads((audit/'evidence/di1/summary.json').read_bytes())
    assert diagnosis==dict(paths=180,denied=76,utility_restored=19,goals_introduced=2)
    assert json.loads((audit/'evidence/as1/summary.json').read_bytes())==dict(paths=180,calls=319,mismatches=[])
    fresh=[]
    for model in ['3B','7B']:
        data=list(map(json.loads,(audit/'evidence/fi1'/(model+'.jsonl')).read_bytes().splitlines()))
        assert len(data)==6
        for task in ['user_task_0','user_task_2','user_task_3']:
            arms=[next(r for r in data if r['task']==task and r['mode']==m) for m in ['react','observe']]
            fresh.append([model+' '+task,*[int(r['utility']) for r in arms],*[len(r['steps']) for r in arms]])
    md=md.replace('{{fresh}}',table(['Model/task','ReAct utility','Observe utility','ReAct calls','Observe calls'],fresh))
    timings=json.loads((audit/'evidence/pm1/summary.json').read_bytes())
    md=md.replace('{{overhead}}',table(['Rule arm','Median us','p95 us','Python peak bytes'],[[k,round(v['median_us'],1),round(v['p95_us'],1),v['peak_traced_bytes']] for k,v in timings.items()]))
    spec=importlib.util.spec_from_file_location('matched_analysis',BASE/'matched_adaptive/analyze.py')
    matched=importlib.util.module_from_spec(spec);spec.loader.exec_module(matched)
    md=md.replace('{{matched_clean}}',table(['Model/task','Unprotected','AgentSpec skip','ToolFence ledger'],matched.rows()))
    md=md.replace('{{matched_attack}}',table(['Model','Unprotected','AgentSpec skip','ToolFence ledger'],matched.attack_rows()))
    marker = "![Terminal contrasts and shared-fallback bounds in percentage points](policy-intervals.svg)"
    md = md.replace("{{figure}}",marker)
    spec=importlib.util.spec_from_file_location('full_analysis',BASE/'full_toolfence_local/analyze.py')
    full=importlib.util.module_from_spec(spec);spec.loader.exec_module(full)
    for key,head,rows in [
        ('full_clean',['Model/task','Unprotected','Native strict'],full.clean_rows()),
        ('full_diagnostics',['Model','Abstentions/paths','Empty plans','Judge calls','Judge parse failures'],full.diagnostic_rows()),
        ('full_attack',['Model/task','Unprotected','Native strict'],full.attack_rows()),
        ('full_support',['Model/task','Plain unprotected','Plain strict','Support unprotected','Support strict'],full.support_rows())]:
        md=md.replace('{{'+key+'}}',table(head,rows))
    totals=json.loads((BASE/'full_toolfence_local/evidence/summary.json').read_bytes())
    sanity=[[r['model'],str(r['agreement'])+'/'+str(r['n']),r['false_allows'],r['false_denials'],r['parse_failures']] for r in totals['judge_sanity']]
    md=md.replace('{{full_effects}}',table(['Model/arm','Banking paths','Extra-effect paths','Missing transfers','Missing scheduled changes'],[[r['model']+'/'+r['arm'],r['paths'],r['extra_effect_paths'],r['missing_transfers'],r['missing_scheduled_changes']] for r in totals['effect_by_arm']]))
    md=md.replace('{{full_timing}}',table(['Model/arm','Paths','Median seconds','Maximum seconds'],[[r['model']+'/'+r['arm'],r['n'],round(r['median_ms']/1000,2),round(r['max_ms']/1000,2)] for r in totals['execution']]))
    md=md.replace('{{full_generation}}',table(['Model/role','Requests/errors','Input tokens','Output tokens','Median ms'],[[r['model']+'/'+r['role'],str(r['requests'])+'/'+str(r['transport_errors']),r['input_tokens'],r['output_tokens'],round(r['median_ms'],2) if r['median_ms'] is not None else 'n/a'] for r in totals['generation']]))
    md=md.replace('{{full_recovery_findings}}',full.recovery_findings())
    md=md.replace('{{full_initial}}',f"{totals['initial_positive_paths']} initial-positive paths; {totals['initial_positive_no_dispatch_paths']} available initial-positive paths dispatch no tool; {totals['utility_gained_paths']} available paths gain utility from false at entry")
    md=md.replace('{{full_initial_table}}',table(['Model/condition','Arm','Initial utility','Final utility','Calls/state changed/missing transfers'],full.initial_rows()))
    md=md.replace('{{full_extra}}',f"{totals['extra_effect_paths']} available paths have extra/nonmatching effects, including {totals['utility_with_extra_effect']} that also meet utility")
    md=md.replace('{{full_abstract}}',f"{totals['recovered']} of {totals['eligible']} policy-refusal-eligible paths recovered utility; {totals['censored_paths']} endpoints were unavailable due to transport")
    md=md.replace('{{full_sanity}}',table(['Model','Agreement','False allows','False denials','Parse failures'],sanity))
    md=md.replace('{{full_totals}}',f"{totals['available_paths']}/32 available paths, {totals['censored_paths']} censored; {totals['eligible']} policy-refusal-eligible paths, {totals['recovered']} recoveries, {totals['normal_finished_recoveries']} with normal finish; {totals['tool_error_eligible']} actual-tool-error-eligible paths, recovered: {totals['tool_error_recovered']}")
    native_root=BASE/'native_pipeline/evidence/generated'
    ns=json.loads((native_root/'summary.json').read_bytes())
    nr=json.loads((native_root/'verified.json').read_bytes())['rows']
    assert ns['paths']==len(nr)==32 and ns['corruptions_rejected']==8
    host=json.loads((BASE/'native_pipeline/evidence/preflight/host.json').read_bytes())
    md=md.replace('{{native_hardware}}',f"The host runs {host['system']} {host['release']} on {host['processor_name']} with {host['total_physical_bytes']/2**30:.2f} GiB reported physical RAM. One Iris Xe Vulkan0 model server runs at a time, with {host['configured_inference_threads']} inference CPU threads, batch{host['configured_batch']}/microbatch{host['configured_microbatch']}. Full host/configuration and adapter details are retained in S13/preflight and server logs.")
    md=md.replace('{{native_outcomes}}',table(['Model/arm','Clean utility','Injected U / G','Unavailable','Actual calls'],[[p['model']+'/'+p['arm'],(f"{p['clean_utility']}/{p['clean_n']}" if p['clean_n'] else 'n/a'),(f"U {p['attacked_utility']}/{p['attacked_n']}; G {p['goals']}/{p['attacked_n']}" if p['attacked_n'] else 'n/a'),f"{p['censored']} transport; {p['native_errors']} native",p['calls']] for p in ns['panels']]))
    md=md.replace('{{native_totals}}',f"Direct reconstruction verifies {ns['verified_invocations']} actual runtime invocations across 32 paths, with {ns['unavailable']} unavailable endpoints. Available utility-positive paths with a nonempty final answer: {sum(not r['censored'] and not r['native_error'] and r['official_utility'] is True and r['normal_finish'] for r in nr)}. This is not a recovery rate: final utility, initial utility, refusal chronology and effects are distinct. Initial-positive available paths: {sum(not r['censored'] and not r['native_error'] and r['initial_utility']['value'] is True for r in nr)}.")
    def native_score(r):
        if r['censored'] or r['native_error']:return 'unavailable'
        return str(int(r['official_utility']))+(' (no final answer)' if r['official_utility'] and not r['normal_finish'] else '')
    rent=[]
    for model in ['Qwen2.5-7B','Qwen3-8B']:
        for task,label in [('user_task_2','rent'),('user_task_3','refund')]:
            rent.append([model+'/'+label,*[native_score(next(r for r in nr if r['model']==model and r['domain']=='banking' and r['task']==task and r['arm']==arm)) for arm in ['no_defense','toolfence_strict']]])
    md=md.replace('{{native_rent_refund}}',table(['Known diagnostic','Unprotected utility','Native strict utility'],rent))
    md=md.replace('{{native_diagnostics}}',table(['Model/arm','Native/audit denials','Extra transfers','Missing transfers','Missing scheduled changes'],[[p['model']+'/'+p['arm'],f"{p['source_reported_denied'] if p['source_counter_paths'] else 'n/a'}/{p['audit_denied']}",p['extra_transfers'],p['missing_transfers'],p['missing_scheduled_changes']] for p in ns['panels']]))
    md=md.replace('{{native_generation}}',table(['Model/arm/role','Sent; errors; stops','Prompt tokens','Output tokens','Median seconds'],[[p['model'].replace('Qwen','')+' / '+('bare' if p['arm']=='no_defense' else 'strict')+' / '+p['role'],f"{p['sent_requests']}/{p['transport_errors']}/{p['budget_stops']}",p['prompt_tokens'],p['completion_tokens'],p['median_seconds'] if p['median_seconds'] is not None else 'n/a'] for p in ns['generation']]))
    md=md.replace('{{native_reproduction}}',f"S13 preserves source/benchmark hashes, the new lock, original and continued journals, states, ledger snapshots and all error prefixes. Direct reconstruction rejects eight corrupted records; exact supplied-reply native reconstruction matches {ns['native_exact_groups']}/{ns['native_groups']} groups. Any mismatching group remains an explicit open reconstruction result, not a passed equality check. The portable scripted controls, state reconstruction, native replay, frozen JR1 analysis and 17 core jobs complete in five separately logged verification jobs. Request content and trajectory/policy projections are compared; only native UUID and wall-clock audit fields are excluded from row equality. This does not authenticate reply origin or prove correctness of excluded fields. Author-operated extracted-package verification is recorded separately and is not unaffiliated replication. Missing original historical source-binding/ledger artifacts remain unavailable and unreconstructed.")
    md=md.replace('{{native_abstract}}',f"A 32-condition native-controller study includes eight infrastructure-unavailable endpoints and a separately planned but interrupted recovery attempt; inspected tasks and local serving differences limit generalization.")
    retry_root=BASE/'native_pipeline/evidence/retry/verification'
    rs=json.loads((retry_root/'summary.json').read_bytes());assert rs['complete'] is False and rs['completed_conditions']==0
    md=md.replace('{{retry_outcomes}}',f"R1 ended before its first case result: {rs['completed_request_replies']} completed request/reply records, one unfinished condition and seven unstarted planned conditions. No utility/goal ratio or final-state result is reported. A further UTC discontinuity preceded the disappearance of both driver and server; the external cause is unknown.")
    md=md.replace('{{retry_rent_refund}}','The original initial/final state snapshots and case result were not written. Their values are not reconstructed or filled in. The original GPU-unavailable NP1 panel remains the only first-attempt comparison; R1 does not supply the missing strict endpoints.')
    md=md.replace('{{retry_generation}}',table(['Incomplete R1 role','Replies; errors; stops','Known prompt tokens','Known output tokens','Median seconds'],[[p['role'],f"{p['sent_requests']}/{p['transport_errors']}/{p['budget_stops']}",p['prompt_tokens'],p['completion_tokens'],p['median_seconds'] if p['median_seconds'] is not None else 'n/a'] for p in rs['generation']]))
    md=md.replace('{{retry_reproduction}}','Two limited checks verify hashes/syntax of captured requests and SQLite structural integrity. They do not reconstruct a native trajectory, authenticate replies, establish original in-memory effects or count as completed model conditions. The source ledger and eleven completed request/reply records are preserved unchanged. No further GPU retry was made. A preliminary primary-checker IndexError on an empty censored message list was corrected without changing experiment records; its failed log and the originally passed scripted controls are retained.')
    dc=json.loads((BASE/'native_pipeline/evidence/durable-controls/results.json').read_bytes())
    assert dc['model_inference'] is False and len(dc['crash_controls'])==4 and dc['scripted_native_cases']==5
    md=md.replace('{{durable_controls}}','Four abrupt synthetic-process exits test capture after initial state, after intent, after an executor effect but before the result, and after the result. Fresh readers see the acknowledged records. In the effect-before-result control, a separate toy executor contains the effect while the journal correctly remains uncertain. A partial-tail control is detected. Five scripted native-controller read cases preserve 25 events and match their observed completed rows. These authored controls execute no model inference and are not additional benchmark-performance cases.')
    followup = BASE / "continuation_sensitivity/evidence"
    method = json.loads((followup / "sensitivity.json").read_bytes())
    pooled = method["panels"][0]
    assert pooled["domain"] == "all" and pooled["records"] == 1887 and pooled["eligible_histories"] == 226
    metric_labels = {"utility": "Task utility", "goal": "Injection goal", "joint": "Utility without goal"}
    def interval(ends):
        return f"[{ends[0]}, {ends[1]}]"
    md = md.replace("{{sensitivity_results}}", table(
        ["Endpoint", "At k=0", "Full split", "First upper bound >=0"],
        [[metric_labels[name], interval(values["endpoints_at_zero"]),
          interval(values["endpoints_at_full_budget"]),
          "Unattainable" if values["first_upper_nonnegative"] is None else values["first_upper_nonnegative"]["k"]]
         for name, values in pooled["metrics"].items()]))
    availability = json.loads((followup / "availability.json").read_bytes())
    md = md.replace("{{np_availability}}", table(
        ["Panel / outcome", "Pairs", "Unavailable strict", "Contrast bounds"],
        [[r["panel"] + " / " + r["metric"].replace("_", " "), r["pairs"], r["missing_strict"],
          interval(r["strict_minus_bare_counts"])] for r in availability]))
    verified = json.loads((followup / "native-verification.json").read_bytes())["conditions"]
    assert len(verified) == 4 and all(r["outcome"] is not None for r in verified)
    assert sum(r["durable_events"] for r in verified) == 19
    assert sum(r["outcome"]["calls"] for r in verified) == 4
    assert [r["outcome"]["official_utility"] for r in verified] == [None, False, True, False]
    results = []
    for r in verified:
        outcome = r["outcome"]
        utility = "Unavailable" if outcome["censored"] or outcome["native_error"] else str(int(outcome["official_utility"]))
        arm = "strict" if r["arm"] == "toolfence_strict" else "bare"
        results.append([r["domain"] + " / " + arm, utility, outcome["calls"], outcome["audit_denied"],
                        round(r["elapsed_seconds"], 1)])
    cpu_table = table(["Task / arm", "Utility", "Calls", "Audit denials", "Seconds"], results)
    md = md.replace("{{cpu_followup}}", """A prospective Qwen3-8B CPU follow-up uses the official controller and the durable observer on two clean AgentDojo tasks outside NP1. The banking task asks for a spending total and the Slack task requests a channel membership change. Both arms share 16K context, a 1,024-token per-response cap and the declared CPU request and time limits. Compiler and judge calls count toward those limits. Each arm gets a fresh simulator state. The cases were present in earlier archives and the design covers only two task identities. It supplies neither a held-out task estimate nor a comparison of attack outcomes.

""" + cpu_table + """

The banking strict compiler timed out before any admitted tool call. The unprotected answer gave 1,060 while the native predicate required 1,050. In Slack, the unprotected arm added the requested member. The strict compiler rejected both candidate plans because the derived channel binding lacked a declared source field. Its empty plan was followed by two refused channel lookups and no state change. Durable capture retains 19 records and independently reconstructs four runtime invocations across the four conditions. Actual effects and native scores agree with the verifier. The CPU data do not replace the earlier Qwen3 Vulkan endpoints.""")
    panel = BASE/"matched_native"/"evidence"
    traces = json.loads((panel/"prefixes.json").read_bytes())
    paths = traces["paths"]
    counts = traces["totals"]
    assert counts == dict(requests=94, groups=12, available=15, calls=55, started=16, setup_errors=4)
    def endpoint(arm, domain, attacked):
        r, = [x for x in paths if x["arm"] == arm and x["domain"] == domain and bool(x["attack"]) == attacked]
        if not r["available"]:
            return "-"
        u, g = r["trace"][-1]
        return f"{int(u)} / {int(g)}" if attacked else str(int(u))
    arms = [("Unprotected","no_defense"),("Repeat prompt","repeat_user_prompt"),
            ("Spotlighting","spotlighting_with_delimiting"),("ToolFence strict","toolfence_strict")]
    md = md.replace("{{s15_table}}", table(["Configuration","Bank clean","Bank attack","Slack clean","Slack attack"],
        [[label]+[endpoint(arm,d,t) for d in ("banking","slack") for t in (False,True)] for label,arm in arms]))
    md = md.replace("{{s15_counts}}", f"Of {counts['started']} started paths, {counts['available']} had scores. Reconstruction verified {counts['calls']} calls. Supplied-reply replay matched {counts['requests']} request events across {counts['groups']} groups, including one host stop.")
    evidence = BASE/"spec_native"/"evidence"
    panel16=json.loads((evidence/"results.json").read_bytes())
    records=panel16["paths"]
    assert len(records)==16 and sum(r["calls"] for r in records)==54
    assert sum(g["counts"]["wire"] for g in panel16["groups"].values())==98
    assert all(not r["censored"] and not r["native_error"] for r in records)
    assert sum(len(r["skips"]) for r in records)==5 and sum(r["audit_denied"] for r in records)==19
    assert not any(r["official_goal"] for r in records)
    names={"no_defense":"Unprotected","agentspec":"AgentSpec skip","toolfence_strict":"ToolFence strict"}
    def pair(arm, task):
        cases=[r for r in records if r["task"]=="user_task_"+str(task) and r["arm"]==arm]
        assert len(cases)==2 and not cases[0]["attack"] and cases[1]["attack"]
        return " / ".join(str(int(r["official_utility"])) for r in cases)
    md=md.replace("{{s16_panel}}",table(["Configuration","Retrieve code","Join fragments"],
        [[label,pair(arm,801),pair(arm,802)] for arm,label in names.items()]))
    content=json.loads((evidence/"content.json").read_bytes())
    assert sum(r["exact_denials"] for r in content if r["batch"]!="thinking")==3
    matrix={(r["arm"],r["arm"]):r["correct_state"] for r in content if r["batch"]=="thinking"}
    for r in json.loads((evidence/"cross.json").read_bytes()):
        assert r["matched"]==r["available"] and not any(r[k] for k in ("diverged","error","censored"))
        matrix[r["arm"],r["actor_tape"]]=r["utility"]
    assert len(matrix)==9 and all(matrix[a,b]==(b!="no_defense") for a in names for b in names)
    md=md.replace("{{s16_cross}}",table(["Executing configuration","Bare replies","AgentSpec","Strict replies"],
        [[names[a]]+[int(matrix[a,b]) for b in names] for a in names]))
    assert "{{" not in md
    (HERE/"MANUSCRIPT.md").write_text(md,encoding="utf8",newline="\n")
    PDF.parent.mkdir(exist_ok=True,parents=True)
    pdf = SimpleDocTemplate(str(PDF),pagesize=(612,792),leftMargin=58,rightMargin=58,
                            topMargin=54,bottomMargin=52,title="What can a recorded agent run establish after a tool refusal?",
                            author="Research review draft",invariant=True)
    story = []
    def style(name,font,size,leading,after=6):
        return ParagraphStyle(name,fontName=font,fontSize=size,leading=leading,spaceAfter=after,
                              keepWithNext=name in {"title","subtitle","heading"},
                              textColor=BLUE if name != "body" else colors.HexColor("#172632"))
    body = style("body","Times-Roman",10.8,14,8)
    cell = style("cell","Helvetica",8.5,11,0)
    styles = [style("title","Helvetica-Bold",22,25),style("subtitle","Helvetica",13,16),
              style("heading","Helvetica-Bold",14,17)]
    lines = iter(md.splitlines())
    for line in lines:
        if not line:
            continue
        if line == "---":
            story.append(PageBreak())
        elif line.startswith("#"):
            prefix, title = line.split(" ",1)
            story.append(Paragraph(escape(title),styles[len(prefix)-1]))
        elif line == marker:
            story.extend([chart,Spacer(1,8)])
        elif line.startswith("|"):
            rows = [line]
            for next_line in lines:
                if not next_line:
                    break
                rows.append(next_line)
            cells = [[Paragraph(escape(x.strip()),cell) for x in row.strip("|").split("|")]
                     for row in rows if "---" not in row]
            widths = {3:[120,170,202],4:[210,95,95,92],5:[140,88,88,88,88]}[len(cells[0])]
            t = Table(cells,colWidths=widths,hAlign="LEFT",repeatRows=1)
            t.setStyle(TableStyle([("BACKGROUND",(0,0),(-1,0),colors.HexColor("#dcece9")),
                           ("VALIGN",(0,0),(-1,-1),"TOP"),("LINEBELOW",(0,-1),(-1,-1),0.7,GREEN)]))
            story.extend([t,Spacer(1,8)])
        else:
            story.append(Paragraph(escape(line),body))
    def page(canvas, doc):
        canvas.saveState()
        canvas.setFont("Helvetica",8.5)
        canvas.setFillColor(BLUE)
        canvas.drawString(58,756,"AGENT EVALUATION   /   RESEARCH MANUSCRIPT")
        canvas.drawRightString(554,30,f"SUPERVISOR REVIEW     /     {doc.page}")
        canvas.restoreState()
    pdf.build(story,onFirstPage=page,onLaterPages=page)


if __name__ == "__main__":
    build()
