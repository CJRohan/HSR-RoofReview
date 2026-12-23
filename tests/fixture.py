"""Generate a synthetic assignment outside the repo. Requires Pillow."""
import base64, io, json, sys, zipfile
from PIL import Image, ImageDraw

shape = (2352, 1512)
def picture(mode, base, fill):
    im = Image.new(mode, shape, base)
    ImageDraw.Draw(im).rectangle((0, 0, 399, 1511), fill)
    return im

def pack(image):
    reverse = bytes(int(f'{i:08b}'[::-1], 2) for i in range(256))
    return base64.b64encode(image.tobytes().translate(reverse)).decode()

rgb = io.BytesIO()
picture('RGB', '#486373', '#9d786a').save(rgb, 'PNG')
blank = pack(Image.new('1', shape))
support = pack(picture('1', 1, 0))
tiles = [dict(id=f'G01_{i:02}', batch='A', m=blank, s=support) for i in range(27)]
dataset = '51d83579314f50e0a3a2bfad6c1e49ffde036052b50bf474f5e22baaff39aa12'
kit = dict(dataset=dataset, key='A', tiles=tiles)
with zipfile.ZipFile(sys.argv[1], 'x') as f:
    f.writestr('Review.html', 'const kit='+json.dumps(kit)+';', zipfile.ZIP_DEFLATED)
    for t in tiles:
        f.writestr('RGB/'+t['id']+'.png', rgb.getvalue())
