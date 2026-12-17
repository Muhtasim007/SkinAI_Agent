"""Render the author draft. Requires reportlab 4.4.9."""
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "benchmark_extension"))
from intervals import figure
from xml.sax.saxutils import escape
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph, Table, TableStyle

ink,teal,grey = "#163146","#006860","#4C6071"
def paragraph(text,font,size,leading,color,space,top=0):
    block = Paragraph(escape(text),ParagraphStyle("body",fontName=font,fontSize=size,
                    leading=leading,textColor=colors.HexColor(color)))
    return block,space,top

def elements(page,scale):
    lines = page.strip().splitlines()
    while lines:
        line = lines.pop(0)
        if not line:
            continue
        if line.startswith("!["):
            yield figure(),8,1
        elif line.startswith("# "):
            yield paragraph(line[2:],"Helvetica-Bold",23*scale,27*scale,ink,10)
        elif line.startswith("## "):
            yield paragraph(line[3:],"Helvetica",14*scale,17*scale,teal,12)
        elif line.startswith("### "):
            yield paragraph(line[4:],"Helvetica-Bold",12.8*scale,15*scale,teal,4,5)
        elif line.startswith("|"):
            table = [line]
            while lines and lines[0].startswith("|"):
                table.append(lines.pop(0))
            rows = [[s.strip() for s in r.strip("|").split("|")] for r in table if not r.startswith("|---")]
            obj = Table(rows,colWidths=[214,155,139],rowHeights=18*scale)
            obj.setStyle(TableStyle([("FONTNAME",(0,0),(-1,0),"Helvetica-Bold"),
                 ("FONTNAME",(0,1),(-1,-1),"Helvetica"),("FONTSIZE",(0,0),(-1,-1),9.3*scale),
                 ("ALIGN",(1,0),(-1,-1),"RIGHT"),("VALIGN",(0,0),(-1,-1),"MIDDLE"),
                 ("BACKGROUND",(0,0),(-1,0),colors.HexColor(ink)),("TEXTCOLOR",(0,0),(-1,0),colors.white),
                 ("ROWBACKGROUNDS",(0,1),(-1,-1),[colors.HexColor("#ecf4f4"),colors.white]),
                 ("LINEBELOW",(0,-1),(-1,-1),0.6,colors.HexColor(teal))]))
            yield obj,10,2
        elif line.startswith("> "):
            yield paragraph(line[2:],"Helvetica-Bold",10.2*scale,13*scale,teal,10,2)
        elif line.startswith("["):
            yield paragraph(line,"Helvetica",9*scale,11*scale,grey,2)
        else:
            yield paragraph(line,"Times-Roman",11.4*scale,14.4*scale,ink,7)

def render(source,output):
    output.parent.mkdir(exist_ok=True,parents=True)
    c=Canvas(str(output),pagesize=(612,792),invariant=True)
    c.setTitle("What agent replays can establish")
    c.setAuthor("Author review draft")
    pages=source.read_text(encoding="utf8").split("\n---\n")
    for index,page in enumerate(pages,1):
        c.setFillColor(colors.HexColor(teal))
        c.setFont("Helvetica-Bold",8.6)
        c.drawString(52,755,"TOOL-USING AGENTS     /     RUNTIME ENFORCEMENT")
        c.drawRightString(560,755,"RESEARCH REVISION     /     16 DEC 2026")
        c.setStrokeColor(colors.HexColor(teal))
        c.line(52,745,560,745)
        for i in range(106,75,-1):
            blocks = list(elements(page,i/100))
            height = sum(obj.wrap(508,750)[1]+space+top for obj,space,top in blocks)
            if height<=674:
                break
        assert height<=674
        y=729
        for obj,space,top in blocks:
            y-=obj.wrap(508,750)[1]+top
            obj.drawOn(c,52,y)
            y-=space
        print(index,i,height)
        c.setFillColor(colors.HexColor(grey))
        c.setFont("Helvetica",8.5)
        c.line(52,45,560,45)
        c.drawString(52,29,"Author review draft    /    Local execution and archived model trajectories")
        c.drawRightString(560,29,f"{index}   /   {len(pages)}")
        c.showPage()
    c.save()

if __name__=="__main__":
    render(Path(sys.argv[1]),Path(sys.argv[2]))
