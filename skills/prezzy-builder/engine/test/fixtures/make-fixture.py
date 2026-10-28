#!/usr/bin/env python3
"""Generate the synthetic PPTX fixture for the importer tests (generic content only).

    python3 make-fixture.py [out.pptx]    # default: synthetic.pptx next to this script
Needs python-pptx and Pillow. Fixtures only: the importer itself is Node.
"""
import io, os, sys
from PIL import Image, ImageDraw
from pptx import Presentation
from pptx.util import Emu, Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE, MSO_CONNECTOR
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "synthetic.pptx")
prs = Presentation()
prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)
TITLE, TITLE_ONLY, BLANK, CONTENT = prs.slide_layouts[0], prs.slide_layouts[5], prs.slide_layouts[6], prs.slide_layouts[1]


def box(slide, shape, x, y, w, h, color, rot=0, text=None):
    s = slide.shapes.add_shape(shape, Inches(x), Inches(y), Inches(w), Inches(h))
    s.fill.solid(); s.fill.fore_color.rgb = RGBColor.from_string(color)
    s.line.fill.background()
    s.rotation = rot
    if text:
        s.text_frame.text = text
    return s


def flip(s, h=False, v=False):
    x = s._element.spPr.find("{http://schemas.openxmlformats.org/drawingml/2006/main}xfrm")
    if h: x.set("flipH", "1")
    if v: x.set("flipV", "1")


# 1. title slide
s = prs.slides.add_slide(TITLE)
s.shapes.title.text = "Sample planning review"
s.placeholders[1].text = "A synthetic deck for importer tests"

# 2. presets, rotation, flips, a connector, a gradient, mixed runs
s = prs.slides.add_slide(TITLE_ONLY)
s.shapes.title.text = "Shapes, rotation and flips"
box(s, MSO_SHAPE.RECTANGLE, 0.6, 1.8, 2.0, 1.2, "1F4E79", text="Rect")
box(s, MSO_SHAPE.ROUNDED_RECTANGLE, 3.0, 1.8, 2.0, 1.2, "C55A11")
box(s, MSO_SHAPE.OVAL, 5.4, 1.8, 2.0, 1.2, "548235")
box(s, MSO_SHAPE.ISOSCELES_TRIANGLE, 7.8, 1.8, 1.6, 1.2, "7030A0")
box(s, MSO_SHAPE.CHEVRON, 9.8, 1.8, 2.0, 1.2, "BF9000")
box(s, MSO_SHAPE.RIGHT_ARROW, 0.6, 3.6, 2.4, 1.0, "2E75B6", rot=30)
flip(box(s, MSO_SHAPE.RIGHT_ARROW, 3.6, 3.6, 2.4, 1.0, "2E75B6"), h=True)
flip(box(s, MSO_SHAPE.RIGHT_TRIANGLE, 6.6, 3.4, 1.6, 1.4, "A9D18E"), v=True)
box(s, MSO_SHAPE.PENTAGON, 8.8, 3.6, 2.2, 1.0, "F4B183", rot=-15)
g = box(s, MSO_SHAPE.RECTANGLE, 0.6, 5.4, 3.0, 1.2, "000000")
g.fill.gradient(); g.fill.gradient_angle = 0
g.fill.gradient_stops[0].color.rgb = RGBColor(0x1F, 0x4E, 0x79); g.fill.gradient_stops[1].color.rgb = RGBColor(0xDE, 0xEB, 0xF7)
c = s.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(4.2), Inches(6.4), Inches(7.0), Inches(5.4))
c.line.color.rgb = RGBColor(0xC0, 0x00, 0x00); c.line.width = Pt(3)
ln = c.line._get_or_add_ln()
ln.append(ln.makeelement("{http://schemas.openxmlformats.org/drawingml/2006/main}tailEnd", {"type": "triangle"}))
tb = s.shapes.add_textbox(Inches(7.6), Inches(5.3), Inches(5.0), Inches(1.4))
tf = tb.text_frame; tf.word_wrap = True
p = tf.paragraphs[0]
for t, b, i, col in (("Mixed ", False, False, "222222"), ("bold ", True, False, "C00000"), ("and italic ", False, True, "1F4E79"),
                     ("runs in one paragraph that is long enough to wrap", False, False, "222222")):
    r = p.add_run(); r.text = t; r.font.size = Pt(20); r.font.bold = b; r.font.italic = i
    r.font.color.rgb = RGBColor.from_string(col)
c = s.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(0.6), Inches(7.0), Inches(6.0), Inches(7.0))  # dashed rule
c.line.color.rgb = RGBColor(0x80, 0x80, 0x80); c.line.width = Pt(1)
c.line._get_or_add_ln().append(c.line._get_or_add_ln().makeelement("{http://schemas.openxmlformats.org/drawingml/2006/main}prstDash", {"val": "sysDash"}))
d = box(s, MSO_SHAPE.RECTANGLE, 9.8, 0.4, 2.8, 0.8, "FFFFFF")  # dashed outline
d.line.color.rgb = RGBColor(0xC0, 0x00, 0x00); d.line.width = Pt(1.5)
d.line._get_or_add_ln().append(d.line._get_or_add_ln().makeelement("{http://schemas.openxmlformats.org/drawingml/2006/main}prstDash", {"val": "dash"}))

# 3. groups: non-uniform scale with a 90-degree child, and a nested rotated group
s = prs.slides.add_slide(TITLE_ONLY)
s.shapes.title.text = "Groups and transforms"
grp = s.shapes.add_group_shape()
box(grp, MSO_SHAPE.RECTANGLE, 1.0, 2.0, 3.0, 0.3, "1F4E79")
box(grp, MSO_SHAPE.RECTANGLE, 1.0, 2.6, 3.0, 0.3, "C55A11", rot=90)   # turned 90 inside a stretched group
box(grp, MSO_SHAPE.OVAL, 3.0, 3.2, 1.0, 1.0, "548235")
x = grp._element.grpSpPr.find("{http://schemas.openxmlformats.org/drawingml/2006/main}xfrm")
ext = x.find("{http://schemas.openxmlformats.org/drawingml/2006/main}ext")
ext.set("cx", str(int(ext.get("cx")) * 2))  # 2x wide, 1x tall: non-uniform scale
outer = s.shapes.add_group_shape()
inner = outer.shapes.add_group_shape()
box(inner, MSO_SHAPE.RECTANGLE, 8.0, 2.0, 2.0, 1.0, "7030A0", text="Nested")
box(inner, MSO_SHAPE.ISOSCELES_TRIANGLE, 10.2, 2.0, 1.0, 1.0, "BF9000")
box(outer, MSO_SHAPE.OVAL, 8.5, 4.0, 1.5, 1.5, "2E75B6")
outer.rotation = 20

# 4. a cropped image, bullets with levels, mixed runs
s = prs.slides.add_slide(CONTENT)
s.shapes.title.text = "Image crop and bullets"
im = Image.new("RGB", (800, 600), "#DEEBF7"); d = ImageDraw.Draw(im)
for i in range(0, 800, 100):
    d.rectangle([i, 0, i + 49, 599], fill="#1F4E79")
d.ellipse([300, 200, 500, 400], fill="#C00000")
buf = io.BytesIO(); im.save(buf, "PNG"); buf.seek(0)
pic = s.shapes.add_picture(buf, Inches(7.4), Inches(1.8), Inches(5.0), Inches(3.75))
pic.crop_left, pic.crop_right, pic.crop_top, pic.crop_bottom = 0.25, 0.0, 0.1, 0.15
body = s.placeholders[1]
body.left, body.top, body.width, body.height = Inches(0.6), Inches(1.8), Inches(6.4), Inches(4.8)
tf = body.text_frame
tf.text = "Demand grew in every region this year"
for lvl, t in ((1, "North led with the largest gain"), (1, "South recovered after a slow start"), (0, "Costs stayed flat")):
    p = tf.add_paragraph(); p.text = t; p.level = lvl
p = tf.add_paragraph()
r = p.add_run(); r.text = "Next: "; r.font.bold = True
r = p.add_run(); r.text = "confirm the budget"; r.font.color.rgb = RGBColor(0xC0, 0x00, 0x00)

# 5. hidden slide
s = prs.slides.add_slide(TITLE_ONLY)
s.shapes.title.text = "Backup material"
box(s, MSO_SHAPE.RECTANGLE, 1, 2, 4, 2, "808080", text="Hidden from the show")
s._element.set("show", "0")

# 6. centered and anchored text
s = prs.slides.add_slide(BLANK)
t = box(s, MSO_SHAPE.ROUNDED_RECTANGLE, 2.0, 1.5, 9.3, 4.5, "F2F2F2", text="Centered text, anchored to the middle of the box")
t.line.color.rgb = RGBColor(0x1F, 0x4E, 0x79); t.line.width = Pt(2)
tf = t.text_frame; tf.vertical_anchor = MSO_ANCHOR.MIDDLE
for p in tf.paragraphs:
    p.alignment = PP_ALIGN.CENTER
    for r in p.runs:
        r.font.size = Pt(40); r.font.color.rgb = RGBColor(0x1F, 0x4E, 0x79)

A = "{http://schemas.openxmlformats.org/drawingml/2006/main}"


def ppr(p, xml):
    """Append raw DrawingML children to a paragraph's pPr (spacing, bullets) in schema order."""
    from lxml import etree
    pPr = p._p.get_or_add_pPr()
    for el in etree.fromstring(f'<x xmlns:a="{A[1:-1]}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">{xml}</x>'):
        pPr.append(el)
    return pPr


# 7. text spacing, empty paragraphs, numbering with a buNone break, underline and super/subscript
s = prs.slides.add_slide(TITLE_ONLY)
s.shapes.title.text = "Spacing and runs"
tb = s.shapes.add_textbox(Inches(0.6), Inches(1.6), Inches(6.0), Inches(5.4))
tf = tb.text_frame; tf.word_wrap = True
items = [("Item A", "num"), ("", "num"), ("Item B", "num"), ("Note without a number", "none"), ("Item C", "num"), ("", None), ("Item D after a gap", None)]
for i, (t, kind) in enumerate(items):
    p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
    if t:
        r = p.add_run(); r.text = t; r.font.size = Pt(20)
    else:
        p._p.get_or_add_endParaRPr().set("sz", "2000")
    p.space_after = Pt(6)
    if kind == "num":
        ppr(p, '<a:buFont typeface="+mj-lt"/><a:buAutoNum type="arabicParenR"/>').set("marL", "342900")
        p._p.pPr.set("indent", "-342900")
    elif kind == "none":
        ppr(p, '<a:buNone/>').set("marL", "342900")
p = tf.add_paragraph(); p.add_line_break()  # <a:br> before and after the text: an empty line each side
r = p.add_run(); r.text = "Item E between line breaks"; r.font.size = Pt(20); p.add_line_break()
p = tf.add_paragraph(); r = p.add_run(); r.text = "Item F"; r.font.size = Pt(20)
tb = s.shapes.add_textbox(Inches(7.0), Inches(1.6), Inches(5.6), Inches(5.4))
tf = tb.text_frame; tf.word_wrap = True
p = tf.paragraphs[0]
for t, u, base in (("Underlined", True, None), (" then the 3", False, None), ("rd", False, "30000"), (" and H", False, None), ("2", False, "-25000"), ("O", False, None)):
    r = p.add_run(); r.text = t; r.font.size = Pt(24); r.font.underline = u
    if base: r._r.get_or_add_rPr().set("baseline", base)
for t, bef, aft, ln in (("Twelve points before", "spcPts:1200", None, None), ("Half a line before, double line spacing on a paragraph long enough to wrap", "spcPct:50000", None, "spcPct:200000"),
                       ("", None, None, None), ("Eighteen points of fixed line height", None, "spcPts:600", "spcPts:1800")):
    p = tf.add_paragraph()
    if t:
        r = p.add_run(); r.text = t; r.font.size = Pt(18)
    else:
        p._p.get_or_add_endParaRPr().set("sz", "3600")  # an empty line at 36 pt
    xml = "".join(f'<a:{tag}><a:{v.split(":")[0]} val="{v.split(":")[1]}"/></a:{tag}>' for tag, v in (("lnSpc", ln), ("spcBef", bef), ("spcAft", aft)) if v)
    if xml: ppr(p, xml)
p = tf.add_paragraph(); r = p.add_run(); r.text = "Small bullet in its own font"; r.font.size = Pt(20)
ppr(p, '<a:buSzPct val="80000"/><a:buFont typeface="Arial"/><a:buChar char="&#8226;"/>').set("marL", "228600")
p._p.pPr.set("indent", "-228600")
# shrink-on-overflow saved by another tool at 90%, off PowerPoint's steps: PowerPoint refits it, here to 100% since it fits
tb = s.shapes.add_textbox(Inches(7.0), Inches(0.3), Inches(5.6), Inches(0.8))
tb.text_frame.text = "Short refit title"; tb.text_frame.paragraphs[0].runs[0].font.size = Pt(24)
bp = tb.text_frame._txBody.bodyPr; bp.set("wrap", "square")
for el in list(bp): bp.remove(el)
bp.append(bp.makeelement(A + "normAutofit", {"fontScale": "90000"}))
# a digit in a circle beside a numbered line, on its baseline: each box keeps its own words when pinned
dot = box(s, MSO_SHAPE.OVAL, 0.1, 1.62, 0.4, 0.4, "1F4E79", text="1")
dot.text_frame.paragraphs[0].runs[0].font.size = Pt(16)

# 8. a native table (fills, borders, merges, margins, anchoring, a row that must grow, a picture-bullet status glyph), a pie and a chart
s = prs.slides.add_slide(TITLE_ONLY)
s.shapes.title.text = "Table and chart"
gt = s.shapes.add_table(4, 3, Inches(0.6), Inches(1.6), Inches(7.2), Inches(2.0))
tbl = gt.table
tbl.first_row = False; tbl.horz_banding = False
for i, w in enumerate((2.0, 3.6, 1.6)): tbl.columns[i].width = Inches(w)
for row in tbl.rows: row.height = Inches(0.5)
glyph = Image.new("RGBA", (200, 200), (0, 0, 0, 0)); d = ImageDraw.Draw(glyph)
d.pieslice([0, 0, 199, 199], 90, 270, fill="#548235"); d.pieslice([0, 0, 199, 199], 270, 90, fill="#BF9000")
buf = io.BytesIO(); glyph.save(buf, "PNG"); buf.seek(0)
_, rid = s.part.get_or_add_image_part(buf)
cells = {(0, 0): ("Header A", "1F4E79"), (0, 1): ("Header B spans two columns", "1F4E79"), (1, 0): ("Row 1 spans two rows", "DEEBF7"),
         (1, 1): ("A long cell that must wrap onto several lines, so PowerPoint grows this row past its stored height", "F2F2F2"),
         (1, 2): (" ", "F2F2F2"), (2, 1): ("Item B", "FFFFFF"), (2, 2): ("20", "FFFFFF"), (3, 0): ("Row 3", "DEEBF7"), (3, 1): ("Item C", "F2F2F2"), (3, 2): ("30", "F2F2F2")}
tbl.cell(0, 1).merge(tbl.cell(0, 2)); tbl.cell(1, 0).merge(tbl.cell(2, 0))
for (ri, ci), (t, col) in cells.items():
    c = tbl.cell(ri, ci); c.text = t
    c.fill.solid(); c.fill.fore_color.rgb = RGBColor.from_string(col)
    c.margin_left = c.margin_right = Inches(0.08); c.vertical_anchor = MSO_ANCHOR.MIDDLE
    for p in c.text_frame.paragraphs:
        for r in p.runs:
            r.font.size = Pt(14); r.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF) if ri == 0 else RGBColor(0x22, 0x22, 0x22)
    tcPr = c._tc.get_or_add_tcPr()
    from lxml import etree
    for i, side in enumerate(("lnL", "lnR", "lnT", "lnB")):  # schema order: borders before the fill
        ln = etree.SubElement(tcPr, A + side, w="19050"); f = etree.SubElement(ln, A + "solidFill")
        etree.SubElement(f, A + "srgbClr", val="808080")
        tcPr.insert(i, ln)
    if (ri, ci) == (1, 2):  # status glyph: a picture bullet on a lone space, centered
        p = c.text_frame.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
        ppr(p, f'<a:buSzPct val="180000"/><a:buBlip><a:blip r:embed="{rid}"/></a:buBlip>').set("marL", "285750")
        p._p.pPr.set("indent", "-285750")
pie = box(s, MSO_SHAPE.PIE, 8.4, 1.6, 0.6, 0.6, "BF9000")
pie.adjustments[0], pie.adjustments[1] = 54, 162  # 60000ths of a degree over 100000: 90 to 270 degrees
from pptx.chart.data import CategoryChartData
from pptx.enum.chart import XL_CHART_TYPE
cd = CategoryChartData(); cd.categories = ["Q1", "Q2", "Q3"]; cd.add_series("Series 1", (10, 20, 30))
s.shapes.add_chart(XL_CHART_TYPE.COLUMN_CLUSTERED, Inches(8.4), Inches(2.6), Inches(4.4), Inches(3.6), cd)
# theme fonts: one installed on most Linux machines, so the importer can embed its files
from pptx.opc.constants import RELATIONSHIP_TYPE as RT
th = prs.slide_master.part.part_related_by(RT.THEME)
th._blob = th.blob.replace(b'typeface="Calibri Light"', b'typeface="DejaVu Sans"').replace(b'typeface="Calibri"', b'typeface="DejaVu Sans"')
prs.save(OUT)
print(OUT)
