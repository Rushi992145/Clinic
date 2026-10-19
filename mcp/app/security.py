import base64
import hashlib
import secrets

from cryptography.hazmat.primitives.ciphers.aead import AESGCM


def _key(secret: str) -> bytes:
    return hashlib.sha256(secret.encode()).digest()


def encrypt(value: str, secret: str) -> str:
    nonce = secrets.token_bytes(12)
    payload = AESGCM(_key(secret)).encrypt(nonce, value.encode(), None)
    encode = lambda data: base64.urlsafe_b64encode(data).decode().rstrip("=")
    return f"{encode(nonce)}.{encode(payload)}"


def decrypt(value: str, secret: str) -> str:
    nonce, payload = value.split(".", 1)
    decode = lambda data: base64.urlsafe_b64decode(data + "=" * (-len(data) % 4))
    return AESGCM(_key(secret)).decrypt(decode(nonce), decode(payload), None).decode()
