"""يولّد مفتاح توقيع التطبيق داخل GitHub Actions فقط — لا يُحفظ المفتاح في المستودع ولا في أي ملف دائم.

- مع السر ANDROID_SIGNING_SEED: المفتاح والشهادة يُشتقّان منه حتميًا، فكل بناء يحمل التوقيع نفسه
  (التحديث فوق النسخة السابقة يعمل، وبصمة assetlinks ثابتة). تغيير السر = مفتاح جديد = حذف التطبيق وإعادة تثبيته.
- بدونه: مفتاح عشوائي مؤقت (نسخة تجريبية).

الحتمية تعتمد على إصدار pycryptodome المثبّت في مسار البناء؛ لا يُرفع إصداره دون اختبار ثبات البصمة.
"""
import datetime
import hashlib
import os
import sys

from Crypto.Hash import SHAKE256
from Crypto.PublicKey import RSA
from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.x509.oid import NameOID

MIN_SEED_LENGTH = 20


def build(seed: str):
    if seed:
        if len(seed) < MIN_SEED_LENGTH:
            sys.exit(f'ANDROID_SIGNING_SEED must be at least {MIN_SEED_LENGTH} characters')
        stream = SHAKE256.new(b'bestcare-android-signing-v1\x00' + seed.encode('utf-8'))
        rsa = RSA.generate(2048, randfunc=stream.read)
    else:
        rsa = RSA.generate(2048)
    key = serialization.load_pem_private_key(rsa.export_key('PEM'), password=None)
    name = x509.Name([
        x509.NameAttribute(NameOID.COMMON_NAME, 'Best Care Clinic Flow'),
        x509.NameAttribute(NameOID.ORGANIZATION_NAME, 'Best Care Consultant Dental Clinics'),
        x509.NameAttribute(NameOID.COUNTRY_NAME, 'SA'),
    ])
    cert = (
        x509.CertificateBuilder()
        .subject_name(name)
        .issuer_name(name)
        .public_key(key.public_key())
        .serial_number(0x42657374436172650001)
        .not_valid_before(datetime.datetime(2026, 1, 1))
        .not_valid_after(datetime.datetime(2076, 1, 1))
        .sign(key, hashes.SHA256())
    )
    return key, cert


def fingerprint(cert) -> str:
    digest = hashlib.sha256(cert.public_bytes(serialization.Encoding.DER)).hexdigest().upper()
    return ':'.join(digest[i:i + 2] for i in range(0, len(digest), 2))


if __name__ == '__main__':
    out_dir = sys.argv[1]
    seed = os.environ.get('ANDROID_SIGNING_SEED', '')
    key, cert = build(seed)
    with open(os.path.join(out_dir, 'key.pem'), 'wb') as handle:
        handle.write(key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption()))
    with open(os.path.join(out_dir, 'cert.pem'), 'wb') as handle:
        handle.write(cert.public_bytes(serialization.Encoding.PEM))
    print(f'permanent={"true" if seed else "false"}')
    print(f'fingerprint={fingerprint(cert)}')
