"""
Audience Management Tool
~~~~~~~~~~~~~~~~~~~~~~~~
Manage Klaviyo segments and lists.

Usage:
    python tools/audiences.py segments
    python tools/audiences.py lists
    python tools/audiences.py segment-size --id SEG123
"""

import argparse
import json

from klaviyo_client import KlaviyoClient


def get_client() -> KlaviyoClient:
    return KlaviyoClient()


def list_segments(limit: int = 50) -> list[dict]:
    """List all segments."""
    client = get_client()
    result = client.get("segments", params={"page[size]": limit})
    segments = result.get("data", [])

    for s in segments:
        attrs = s["attributes"]
        print(f"  {s['id']} | {attrs.get('name', 'N/A')}")

    return segments


def list_lists(limit: int = 50) -> list[dict]:
    """List all lists."""
    client = get_client()
    result = client.get("lists", params={"page[size]": limit})
    lists = result.get("data", [])

    for l in lists:
        attrs = l["attributes"]
        print(f"  {l['id']} | {attrs.get('name', 'N/A')}")

    return lists


def get_segment_size(segment_id: str) -> int:
    """Get the number of profiles in a segment."""
    client = get_client()
    result = client.get(
        f"segments/{segment_id}/profiles",
        params={"page[size]": 1},
    )
    # The total count is in the meta
    total = result.get("meta", {}).get("total", 0)
    print(f"Segment {segment_id}: {total} profiles")
    return total


def get_segment(segment_id: str) -> dict:
    """Get segment details."""
    client = get_client()
    return client.get(f"segments/{segment_id}")


def get_list(list_id: str) -> dict:
    """Get list details."""
    client = get_client()
    return client.get(f"lists/{list_id}")


# ── CLI ────────────────────────────────────────────────

def main():
    parser = argparse.ArgumentParser(description="Klaviyo Audience Manager")
    sub = parser.add_subparsers(dest="action", required=True)

    sub.add_parser("segments")
    sub.add_parser("lists")

    p_size = sub.add_parser("segment-size")
    p_size.add_argument("--id", required=True)

    args = parser.parse_args()

    if args.action == "segments":
        list_segments()
    elif args.action == "lists":
        list_lists()
    elif args.action == "segment-size":
        get_segment_size(args.id)


if __name__ == "__main__":
    main()
