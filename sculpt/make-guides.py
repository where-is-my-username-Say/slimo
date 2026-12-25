# Packs the pictures of the guides (slimo-howto.js) into guides.bin: a list of names with places, then the pictures as webp, 640 by 360.
# python3 make-guides.py folder-with-png-files
import sys, json, struct, io, glob, os
from PIL import Image
head, data, at = {}, [], 0
for f in sorted(glob.glob(os.path.join(sys.argv[1], '*.png'))):
    name = os.path.basename(f)[:-4]; im = Image.open(f).convert('RGB'); w, h = im.size
    if w * 9 > h * 16: n = h * 16 // 9; im = im.crop(((w - n) // 2, 0, (w - n) // 2 + n, h))
    else: n = w * 9 // 16; im = im.crop((0, (h - n) // 2, w, (h - n) // 2 + n))
    b = io.BytesIO(); im.resize((640, 360), Image.LANCZOS).save(b, 'WEBP', quality=74, method=6); b = b.getvalue(); head[name] = [at, len(b)]; data.append(b); at += len(b)
h = json.dumps(head, separators=(',', ':')).encode(); open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'guides.bin'), 'wb').write(struct.pack('<I', len(h)) + h + b''.join(data)); print(len(head), 'pictures', at // 1024, 'KB')
