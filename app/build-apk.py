#!/usr/bin/env python3
"""Packs the Android app: the small shell in app/shell, the game, and a signature (APK signature scheme v2).
   python3 app/build-apk.py KEY.pem [OUT.apk]     The key is made if the file does not exist. KEEP IT, and never put it in the
   repository: Android only installs a new version over an old one that was signed with the same key.
   Rarely needed: the app fetches new versions of the game by itself. Run app/build-files.mjs first."""
import datetime, hashlib, io, json, os, re, struct, sys, zipfile
from cryptography import x509
from cryptography.x509.oid import NameOID
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding, rsa
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PACKAGE, LABEL = 'com.slimo.play', 'Slimo 8'
u32 = lambda n: struct.pack('<I', n); lv = lambda b: u32(len(b)) + b; R32 = lambda b, o: struct.unpack_from('<I', b, o)[0]

def manifest(raw, code, name):
    """Android keeps the manifest in binary form. Changes texts in its table of strings and the version number."""
    assert R32(raw, 0) == 0x00080003; size, count, _, flags, start, styles = struct.unpack_from('<6I', raw, 12)[0:6]; assert not flags & 0x100 and not styles
    texts = []
    for i in range(count):
        o = 8 + start + R32(raw, 36 + i * 4); n = struct.unpack_from('<H', raw, o)[0]; texts.append(raw[o + 2:o + 2 + n * 2].decode('utf-16le'))
    was = list(texts); texts[was.index('com.slimo.game')] = PACKAGE; texts[was.index('Slimo')] = LABEL; ver = [i for i, t in enumerate(was) if re.fullmatch(r'\d+(\.\d+)+', t)]; assert len(ver) == 1; texts[ver[0]] = name; at, body = [], b''
    for t in texts: at.append(len(body)); body += struct.pack('<H', len(t)) + t.encode('utf-16le') + b'\0\0'
    body += b'\0' * (-len(body) % 4); head = 28 + count * 4; pool = struct.pack('<HHI5I', 1, 28, head + len(body), count, 0, flags, head, 0) + b''.join(map(u32, at)) + body
    rest = bytearray(raw[8 + size:]); key = was.index('versionCode'); o = 0; done = 0
    while o < len(rest):
        kind, _, n = struct.unpack_from('<HHI', rest, o)
        if kind == 0x0102:
            first, each, many = struct.unpack_from('<HHH', rest, o + 24)
            for i in range(many):
                a = o + 16 + first + i * each
                if R32(rest, a + 4) == key: struct.pack_into('<I', rest, a + 16, code); done += 1
        o += n
    assert done == 1; out = pool + bytes(rest); return struct.pack('<II', 0x00080003, 8 + len(out)) + out

def archive(files):
    """A zip in which everything stored plainly starts at a multiple of four, as Android wants it."""
    out = io.BytesIO()
    with zipfile.ZipFile(out, 'w') as z:
        for name, data in files:
            q = zipfile.ZipInfo(name, (2025, 1, 1, 0, 0, 0)); plain = name.endswith(('.arsc', '.png', '.mp3')); q.compress_type = zipfile.ZIP_STORED if plain else zipfile.ZIP_DEFLATED; q.external_attr = 0o644 << 16
            if plain: q.extra = b'\0' * (-(out.tell() + 30 + len(name)) % 4)
            z.writestr(q, data, compresslevel=9)
    return out.getvalue()

def digest(parts):
    sums = [hashlib.sha256(b'\xa5' + u32(len(p[i:i + 1048576])) + p[i:i + 1048576]).digest() for p in parts for i in range(0, len(p), 1048576)]; return hashlib.sha256(b'\x5a' + u32(len(sums)) + b''.join(sums)).digest()

def cut(apk):
    end = apk.rfind(b'PK\5\6'); cd = R32(apk, end + 16); return apk[:cd], apk[cd:end], apk[end:]

def sign(apk, key, cert):
    body, cd, end = cut(apk); d = digest([body, cd, end]); der = cert.public_bytes(serialization.Encoding.DER); pub = key.public_key().public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo); ALGO = 0x0103
    data = lv(lv(u32(ALGO) + lv(d))) + lv(lv(der)) + lv(b''); s = key.sign(data, padding.PKCS1v15(), hashes.SHA256()); value = lv(lv(lv(data) + lv(lv(u32(ALGO) + lv(s))) + lv(pub)))
    pair = struct.pack('<QI', 4 + len(value), 0x7109871a) + value; n = len(pair) + 24; block = struct.pack('<Q', n) + pair + struct.pack('<Q', n) + b'APK Sig Block 42'; end = end[:16] + u32(len(body) + len(block)) + end[20:]; return body + block + cd + end

def check(apk):
    """Reads a signed file the way Android does. Returns the fingerprint of the key that signed it."""
    end = apk.rfind(b'PK\5\6'); cd = R32(apk, end + 16); assert apk[cd - 16:cd] == b'APK Sig Block 42'; n = struct.unpack_from('<Q', apk, cd - 24)[0]; start = cd - n - 8; o = start + 8; value = None
    while o < cd - 24:
        l, k = struct.unpack_from('<QI', apk, o); value = apk[o + 12:o + 8 + l] if k == 0x7109871a else value; o += 8 + l
    take = lambda b, o: (b[o + 4:o + 4 + R32(b, o)], o + 4 + R32(b, o)); signer = take(take(value, 0)[0], 0)[0]; data, o = take(signer, 0); sigs, o = take(signer, o); pub, _ = take(signer, o); sig = take(take(sigs, 0)[0], 4)[0]
    key = serialization.load_der_public_key(pub); key.verify(sig, data, padding.PKCS1v15(), hashes.SHA256()); ds, o = take(data, 0); certs, _ = take(data, o); der = take(certs, 0)[0]; assert x509.load_der_x509_certificate(der).public_key() == key
    e = apk[end:end + 16] + u32(start) + apk[end + 20:]; assert take(take(ds, 0)[0], 4)[0] == digest([apk[:start], apk[cd:end], e]), 'contents changed'; return hashlib.sha256(der).hexdigest()

def main():
    path, out = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'Slimo.apk')
    if not os.path.exists(path):
        key = rsa.generate_private_key(65537, 2048)
        with open(os.open(path, os.O_WRONLY | os.O_CREAT, 0o600), 'wb') as f: f.write(key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption()))
    key = serialization.load_pem_private_key(open(path, 'rb').read(), None); who = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, 'Slimo')]); day = lambda y: datetime.datetime(y, 1, 1)
    cert = x509.CertificateBuilder().subject_name(who).issuer_name(who).public_key(key.public_key()).serial_number(2).not_valid_before(day(2025)).not_valid_after(day(2065)).sign(key, hashes.SHA256())
    read = lambda f: open(os.path.join(ROOT, f), 'rb').read(); v = json.loads(read('app-version.json')); pack = json.loads(read('app-files.json')); assert pack['name'] == v['name'], 'run app/build-files.mjs'
    files = [('AndroidManifest.xml', manifest(read('app/shell/AndroidManifest.xml'), v['code'], v['name'])), ('classes.dex', read('app/shell/classes.dex')), ('resources.arsc', read('app/shell/resources.arsc')), ('res/icon.png', read('app/shell/res/icon.png')), ('assets/www/index.html', read('app/boot.html')), ('assets/www/app-files.json', read('app-files.json'))]
    for f, h in pack['files'].items(): data = read(f); assert hashlib.sha256(data).hexdigest()[:16] == h, f + ' changed: run app/build-files.mjs'; files.append(('assets/www/' + ('game.html' if f == 'app/game.html' else f), data))
    apk = sign(archive(files), key, cert); print('signed by', check(apk)); open(out, 'wb').write(apk); print(out, len(apk), 'bytes, version', v['name'], v['code'])
if __name__ == '__main__': main()
