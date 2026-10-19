import pytest

from app.agent.model import create_model


def test_model_requires_configuration():
    with pytest.raises(RuntimeError, match="MODEL_PROVIDER"):
        create_model("", "", "")
