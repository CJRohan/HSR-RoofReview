"""Validate desktop.cjs output against synthetic locked strip and uncertainty."""
from PIL import Image
import sys, io, zipfile
with zipfile.ZipFile(sys.argv[1]) as z:
    assert not z.testzip()
    def mask(kind, tile=0):
        im = Image.open(io.BytesIO(z.read(f'{kind}/G01_{tile:02}.png')))
        assert im.size == (2352, 1512) and im.mode == 'L'
        return im
    valid = mask('Validity')
    assert valid.getpixel((120, 800)) == valid.getpixel((800, 800)) == 0
    assert valid.getpixel((2100, 800)) == 255
    assert mask('Uncertain').getpixel((800, 800)) == 255
    assert mask('Uncertain').getpixel((120, 800)) == 0
    assert not mask('ConfirmedBackground').getbbox()
    assert not mask('Masks').getbbox()
    assert not mask('Validity', 1).getbbox()
    print('Mask checks passed')
