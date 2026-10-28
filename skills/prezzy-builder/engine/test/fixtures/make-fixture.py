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
prs.save(OUT)
print(OUT)
