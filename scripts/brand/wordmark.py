"""Outline Dhikrly's wordmark text in Inter ExtraBold, so the SVG logos need no font.

Run: python3 scripts/brand/wordmark.py > scripts/brand/wordmark.json
Units are em (1 = font size), y down, baseline at 0. Tracking is -0.03em, as on the site.
"""
import json, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

TRACK = -0.03
font = TTFont('app/fonts/inter-latin-800-normal.woff2')
upm = font['head'].unitsPerEm
cmap = font.getBestCmap()
gs = font.getGlyphSet()
hmtx = font['hmtx']

def outline(text):
    pen = SVGPathPen(gs, ntos=lambda v: ('%.4f' % v).rstrip('0').rstrip('.'))
    x = 0.0
    for i, ch in enumerate(text):
        g = cmap[ord(ch)]
        tp = TransformPen(pen, (1 / upm, 0, 0, -1 / upm, x, 0))
        gs[g].draw(tp)
        x += hmtx[g][0] / upm + (TRACK if i < len(text) - 1 else 0)
    return {'d': pen.getCommands(), 'advance': round(x, 4)}

os2 = font['OS/2']
json.dump({
    'capHeight': os2.sCapHeight / upm,
    'xHeight': os2.sxHeight / upm,
    'hikrly': outline('hikrly'),
    'Dhikrly': outline('Dhikrly'),
}, sys.stdout)
