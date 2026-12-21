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
    assert "{{" not in md
    (HERE/"MANUSCRIPT.md").write_text(md,encoding="utf8",newline="\n")
    PDF.parent.mkdir(exist_ok=True,parents=True)
    pdf = SimpleDocTemplate(str(PDF),pagesize=(612,792),leftMargin=58,rightMargin=58,
                            topMargin=54,bottomMargin=52,title="What can a recorded agent run establish after a tool refusal?",
                            author="Research review draft",invariant=True)
    story = []
    def style(name,font,size,leading,after=6):
        return ParagraphStyle(name,fontName=font,fontSize=size,leading=leading,spaceAfter=after,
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
