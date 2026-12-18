"""Horizon wallpapers: the sun half-risen on a full-width horizon, one shorter line below."""
import cairocffi as cairo, os, sys
V = {
  'blue':  dict(bg='#2b3fd6', sun='#ffffff', line='#aab2f0', soft='#7d89e6'),
  'paper': dict(bg='#ffffff', sun='#2b3fd6', line='#121a2b', soft='#a3a8b5'),
  'night': dict(bg='#0e1116', sun='#8291ff', line='#eef0f5', soft='#3c4150'),
  'black': dict(bg='#000000', sun='#ffffff', line='#8a8a8a', soft='#3a3a3a'),
}
SIZES = [
  ('phone','iphone-pro',1179,2556),('phone','iphone-pro-max',1290,2796),
  ('phone','android-fhd',1080,2400),('phone','android-qhd',1440,3200),
  ('tablet','ipad-portrait',2048,2732),('tablet','ipad-landscape',2732,2048),
  ('desktop','desktop-1080p',1920,1080),('desktop','desktop-1440p',2560,1440),
  ('desktop','desktop-4k',3840,2160),('desktop','macbook-pro-16',3456,2234),
  ('desktop','ultrawide',3440,1440),
]
def rgb(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16)/255 for i in (0,2,4))
def draw(v, w, h, path):
    c=V[v]; s=cairo.ImageSurface(cairo.FORMAT_RGB24,w,h); x=cairo.Context(s)
    x.set_source_rgb(*rgb(c['bg'])); x.paint()
    short=min(w,h)
    portrait = h > w
    r = short * (0.30 if portrait else 0.16)
    cy = h * (0.60 if portrait else 0.62)   # horizon height
    cx = w/2
    lw = max(4, r * 0.085)
    # sun
    x.set_source_rgb(*rgb(c['sun'])); x.arc(cx, cy, r, 3.14159265, 0); x.close_path(); x.fill()
    # horizon, edge to edge
    x.set_line_cap(cairo.LINE_CAP_BUTT); x.set_line_width(lw)
    x.set_source_rgb(*rgb(c['line'])); x.move_to(0, cy + lw/2); x.line_to(w, cy + lw/2); x.stroke()
    # shorter line
    x.set_line_cap(cairo.LINE_CAP_ROUND)
    y2 = cy + lw + r*0.36; half = r*0.62
    x.set_source_rgb(*rgb(c['soft'])); x.move_to(cx-half, y2); x.line_to(cx+half, y2); x.stroke()
    s.write_to_png(path)
out=sys.argv[1] if len(sys.argv) > 1 else "public/wallpapers"
for v in V:
    for kind,name,w,h in SIZES:
        d=os.path.join(out,v,kind); os.makedirs(d,exist_ok=True)
        draw(v,w,h,os.path.join(d,f'dhikrly-horizon-{v}-{name}-{w}x{h}.png'))
print('done')
