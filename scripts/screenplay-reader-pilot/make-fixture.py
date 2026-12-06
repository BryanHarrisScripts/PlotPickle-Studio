"""Render only the checked original studio fixture; no files fetched or uploaded."""
import json
import sys
import textwrap
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas

with open(sys.argv[1], encoding="utf-8") as src:
    script = json.load(src)
pdf = canvas.Canvas(sys.argv[2], pagesize=letter, invariant=1)
pdf.setTitle(script["title"] + " | " + script["draft"])
for p in script["pages"]:
    pdf.setFont("Courier", 10)
    pdf.drawString(72, 731, script["title"].upper() + "   /   ORIGINAL STUDY DRAFT V1")
    pdf.drawRightString(540, 731, str(p["number"]) + ".")
    y = 679
    for s in p["scenes"]:
        pdf.setFont("Courier-Bold", 12)
        pdf.drawString(72, y, s["heading"])
        y -= 37
        pdf.setFont("Courier", 12)
        for line in s["passages"]:
            for part in textwrap.wrap(line["text"], width=61, break_long_words=False):
                pdf.drawString(72, y, part)
                y -= 19
            y -= 15
    pdf.showPage()
pdf.save()
