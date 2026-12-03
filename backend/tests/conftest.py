import pytest

from app import rate_limit


@pytest.fixture(autouse=True)
def _reset_rate_limits():
    # Os limites são globais do processo; cada teste começa do zero.
    for limiter in rate_limit.ALL_LIMITERS:
        limiter.clear()
    yield
