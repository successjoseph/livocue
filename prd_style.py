"""Builds the revised PRD & FRD as a PDF, styled to match the original document."""
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_CENTER
from reportlab.platypus import (BaseDocTemplate, PageTemplate, Frame, Paragraph, Spacer,
                                Table, TableStyle, PageBreak, KeepTogether)
from reportlab.platypus.flowables import HRFlowable
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

pdfmetrics.registerFont(TTFont("UI", "C:/Windows/Fonts/segoeui.ttf"))
pdfmetrics.registerFont(TTFont("UIB", "C:/Windows/Fonts/segoeuib.ttf"))
pdfmetrics.registerFontFamily("UI", normal="UI", bold="UIB")

NAVY = colors.HexColor("#17304F")
GREEN = colors.HexColor("#236B57")
TEXT = colors.HexColor("#2B2F36")
MUTED = colors.HexColor("#5A6B85")
ROW = colors.HexColor("#F3F5F7")
LINE = colors.HexColor("#DDE2E8")

TITLE = "AI-Powered Live Presentation Assistant"

body = ParagraphStyle("body", fontName="UI", fontSize=9.5, leading=14, textColor=TEXT, spaceAfter=5)
bullet = ParagraphStyle("bullet", parent=body, leftIndent=10, spaceAfter=3)
flow = ParagraphStyle("flow", parent=body, textColor=MUTED, spaceAfter=2)
h_part = ParagraphStyle("part", fontName="UIB", fontSize=19, leading=24, textColor=NAVY, spaceAfter=10)
h1 = ParagraphStyle("h1", fontName="UIB", fontSize=13, leading=17, textColor=GREEN, spaceBefore=8, spaceAfter=5, keepWithNext=1)
h2 = ParagraphStyle("h2", fontName="UIB", fontSize=11, leading=15, textColor=GREEN, spaceBefore=6, spaceAfter=4, keepWithNext=1)
cell = ParagraphStyle("cell", fontName="UI", fontSize=8.5, leading=11, textColor=TEXT)
cellh = ParagraphStyle("cellh", fontName="UIB", fontSize=8.5, leading=11, textColor=colors.white)

story = []
P = lambda t, s=body: story.append(Paragraph(t, s))
H1 = lambda t: P(t, h1)
H2 = lambda t: P(t, h2)


def bullets(items):
    for i in items:
        P("• " + i, bullet)


def numbered(items):
    for n, i in enumerate(items, 1):
        P(f"{n}. {i}", bullet)


def fr(code, name, text):
    P(f"{code}: {name}: {text}")


def table(rows, widths):
    data = [[Paragraph(c, cellh) for c in rows[0]]] + [[Paragraph(c, cell) for c in r] for r in rows[1:]]
    t = Table(data, colWidths=widths, repeatRows=1)
    style = [("BACKGROUND", (0, 0), (-1, 0), GREEN),
             ("VALIGN", (0, 0), (-1, -1), "TOP"),
             ("BOX", (0, 0), (-1, -1), 0.5, LINE),
             ("LINEBELOW", (0, 1), (-1, -1), 0.5, LINE),
             ("TOPPADDING", (0, 0), (-1, -1), 5), ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
             ("LEFTPADDING", (0, 0), (-1, -1), 6)]
    for r in range(2, len(data), 2):
        style.append(("BACKGROUND", (0, r), (-1, r), ROW))
    t.setStyle(TableStyle(style))
    story.append(t)
    story.append(Spacer(1, 6))


def arrows(steps):
    for n, s in enumerate(steps):
        P(s, flow)
        if n < len(steps) - 1:
            P("↓", flow)


W = A4[0] - 40 * mm
