# Builds src/fonts/roboto-flex.woff2 from the full Roboto Flex in node_modules.
# Keeps only the axes and ranges the app uses (wght 400-750, wdth 75-100,
# GRAD -50-0, opsz whole range) and the Latin characters of Italian and English.
# Needs Python with fonttools and brotli: pip install fonttools brotli
# Run: python scripts/subset-font.py
import io
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset

root = Path(__file__).resolve().parent.parent
src = root / 'node_modules/@fontsource-variable/roboto-flex/files/roboto-flex-latin-full-normal.woff2'
out = root / 'src/fonts/roboto-flex.woff2'

font = TTFont(src)
font = instancer.instantiateVariableFont(font, {
    'wght': (400, 750), 'wdth': (75, 100), 'GRAD': (-50, 0), 'slnt': 0,
    # parametric axes pinned at their defaults
    'XOPQ': None, 'YOPQ': None, 'XTRA': None, 'YTUC': None,
    'YTLC': None, 'YTAS': None, 'YTDE': None, 'YTFI': None,
})
buf = io.BytesIO(); font.flavor = None; font.save(buf); buf.seek(0)
font = TTFont(buf)  # reload: the subsetter fails on the instancer's lazy tables

opts = subset.Options()
opts.flavor = 'woff2'; opts.layout_features = ['*']; opts.notdef_outline = True
sub = subset.Subsetter(opts)
sub.populate(unicodes=[*range(0x20, 0x7F), *range(0xA0, 0x180),
                       0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D,
                       0x2022, 0x2026, 0x2039, 0x203A, 0x20AC, 0x2212])
sub.subset(font)
font.flavor = 'woff2'
font.save(out)
print(out, out.stat().st_size, 'bytes')
