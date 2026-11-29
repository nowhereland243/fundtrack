"""FundTrack MCP Server package."""

from typing import Any

__all__ = [
    "get_category_spikes",
    "get_maslow_and_persona",
    "get_spending_baseline",
    "get_subscriptions_and_leaks",
    "reclassify_transaction",
    "search_transactions",
]


def __getattr__(name: str) -> Any:
    if name in __all__:
        from mcp_server import server

        return getattr(server, name)
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")
