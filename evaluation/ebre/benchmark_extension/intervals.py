"""Vector figure derived from the two analyses. Units are percentage points."""
from pathlib import Path
import csv
from reportlab.graphics.shapes import Drawing,Line,Circle,String,Rect
from reportlab.graphics import renderSVG
from reportlab.lib.colors import HexColor

ROOT=Path(__file__).resolve().parent

def figure():
    def row(name,condition,metric):
        with (ROOT/"evidence"/(name+".csv")).open() as f:
            return next(r for r in csv.DictReader(f) if r["population"]==condition and
                        r["outcome"]==metric and r.get("model","all")=="all")
    ink=HexColor("#163146")
    teal=HexColor("#006860")
    d=Drawing(508,148)
    d.add(Rect(0,0,508,148,fillColor=HexColor("#F2F6F7"),strokeWidth=0,strokeColor=None))
    def text(x,y,s,size=9,bold=False,anchor="start"):
        d.add(String(x,y,s,fontName="Helvetica-Bold" if bold else "Helvetica",
                     fontSize=size,fillColor=ink,textAnchor=anchor))
    text(12,131,"Figure 1    Bounds on the effect of exact matching, in percentage points",10,True)
    def x(v):
        return 270+1.37*v
    for val in (-80,-40,0,40,80):
        d.add(Line(x(val),20,x(val),110,strokeColor=ink if not val else HexColor("#cad6db"),strokeWidth=.6))
        text(x(val),10,str(val),8,anchor="middle")
    for top,p,m,label in [(109,"dojo_attack","goal","AgentDojo injection goal"),
                          (61,"tau_paired","reward","Matched tau-bench reward")]:
        r=row("summary",p,m)
        a=row("drift_sensitivity",p,m)
        text(12,top,label,9,True)
        for i,(title,lo,hi,color) in enumerate([
             ("Shared fallback",r["shared_low"],r["shared_high"],teal),
             ("Allow reply changes",a["drift_low_pp"],a["drift_high_pp"],HexColor("#9B4A2C"))]):
            y=top-13-14*i
            text(12,y-2,title)
            d.add(Line(x(float(lo)),y,x(float(hi)),y,strokeColor=color,strokeWidth=4))
            text(418,y-3,f"{float(lo):+.2f} to {float(hi):+.2f}",8.7)
    return d

if __name__=="__main__":
    renderSVG.drawToFile(figure(),str(ROOT/"intervals.svg"))
