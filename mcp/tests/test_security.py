from app.security import decrypt, encrypt


def test_secret_round_trip() -> None:
    value = encrypt("patient-access-token", "a" * 32)
    assert decrypt(value, "a" * 32) == "patient-access-token"
