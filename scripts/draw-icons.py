# Draws the source images in assets/ that `npm run icons` turns into the Android launcher icons and splash screens.
# The mark is the one of the first-launch screen: a small foil pack, slightly turned, with one empty pocket
# and today's tablet in the accent colour. Colours are the tokens of src/styles.css.
# Needs Python with Pillow: pip install pillow
# Run: python scripts/draw-icons.py && npm run icons
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

root = Path(__file__).resolve().parent.parent / 'assets'
SS = 4   # the mark is drawn at 4x and scaled down, for smooth edges

LIGHT = dict(bg='#f5f1ea', primary='#962a4b', foil1='#f1ece4', foil2='#e4ddd2', edge='#d9d0c4',
             tablet='#fffdf9', tablet_hi='#ffffff', tablet_edge='#b9afa3', pocket='#e0d8cc', shade=(34, 28, 24))
DARK = dict(bg='#161311', primary='#f0a0b4', foil1='#2b2622', foil2='#221e1b', edge='#3d362f',
            tablet='#b3a99d', tablet_hi='#cdc4b9', tablet_edge='#6f655b', pocket='#1a1613', shade=(0, 0, 0))


def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def mix(a, b, t): return tuple(round(x + (y - x) * t) for x, y in zip(a, b))


def pack(c, unit):
    """The foil pack, upright, on a transparent layer of its own size plus room for the shadow (in pixels at SS)."""
    def U(v): return round(v * unit)
    tab, gap, pad = U(104), U(34), U(50)
    w, h = 2 * tab + gap + 2 * pad, 3 * tab + 2 * gap + 2 * pad
    m = U(40)   # room for the shadow
    im = Image.new('RGBA', (w + 2 * m, h + 2 * m), (0, 0, 0, 0))
    box = (m, m, m + w, m + h)
    # shadow
    sh = Image.new('RGBA', im.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle((m, m + U(10), m + w, m + h + U(10)), U(64), fill=c['shade'] + (90,))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(U(18))))
    # foil: a vertical gradient, clipped to the rounded card, with a hairline edge
    grad = Image.new('RGBA', (w, h))
    gd = ImageDraw.Draw(grad)
    for y in range(h):
        gd.line((0, y, w, y), fill=mix(rgb(c['foil1']), rgb(c['foil2']), min(1, y / (h * .7))) + (255,))
    mask = Image.new('L', (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1), U(64), fill=255)
    im.paste(grad, box[:2], mask)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle(box, U(64), outline=c['edge'], width=U(3))
    r = round(tab * .42)
    for row in range(3):
        for col in range(2):
            x, y = m + pad + col * (tab + gap), m + pad + row * (tab + gap)
            t = (x, y, x + tab, y + tab)
            if (row, col) == (0, 0):   # an empty pocket
                d.rounded_rectangle(t, r, fill=c['pocket'])
                d.rounded_rectangle(t, r, outline=mix(rgb(c['pocket']), c['shade'], .18), width=U(3))
            elif (row, col) == (0, 1):   # today's tablet
                d.rounded_rectangle((x - U(10), y - U(10), x + tab + U(10), y + tab + U(10)), r + U(10), fill=c['primary'])
                d.rounded_rectangle((x - U(5), y - U(5), x + tab + U(5), y + tab + U(5)), r + U(5), fill=c['foil1'])
                d.rounded_rectangle(t, r, fill=c['primary'])
            else:   # a tablet, lit from the top left
                d.rounded_rectangle(t, r, fill=c['tablet_edge'])
                d.rounded_rectangle((x + U(2), y + U(2), x + tab - U(2), y + tab - U(2)), r, fill=c['tablet'])
                d.ellipse((x + tab * .18, y + tab * .14, x + tab * .5, y + tab * .42), fill=mix(rgb(c['tablet']), rgb(c['tablet_hi']), .9))
    return im


def mark(c, scale):
    """The pack turned 8 degrees anticlockwise, like the first-launch mark, scaled down from SS."""
    p = pack(c, SS * scale).rotate(8, resample=Image.BICUBIC, expand=True)
    return p.resize((p.width // SS, p.height // SS), Image.LANCZOS)


def centred(size, bg, m):
    im = Image.new('RGBA', (size, size), bg)
    im.alpha_composite(m, ((size - m.width) // 2, (size - m.height) // 2))
    return im


def save(im, name):
    im.save(root / name)
    print('assets/' + name)


m = mark(LIGHT, 1)   # fits the adaptive icon's safe circle (66 of 108 dp)
save(centred(1024, (0, 0, 0, 0), m), 'icon-foreground.png')
save(Image.new('RGBA', (1024, 1024), LIGHT['primary']), 'icon-background.png')
save(centred(1024, LIGHT['primary'], m), 'icon-only.png')
save(centred(2732, LIGHT['bg'], mark(LIGHT, .62)), 'splash.png')
save(centred(2732, DARK['bg'], mark(DARK, .62)), 'splash-dark.png')
