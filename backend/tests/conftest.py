import pytest
from fastapi.testclient import TestClient

import chat
import main
from store import store


@pytest.fixture(autouse=True)
def fresh_store():
    store.reset()
    store.replace_live_signals([])
    chat._buckets.clear()


@pytest.fixture
def client():
    # Not used as a context manager: that would start the live news fetchers.
    return TestClient(main.app)
