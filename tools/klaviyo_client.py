"""
Klaviyo API Base Client
~~~~~~~~~~~~~~~~~~~~~~~
Wraps the Klaviyo REST API v2024-10-15.
All other tools import this client for authenticated requests.
"""

import os
import time
import requests


class KlaviyoClient:
    BASE_URL = "https://a.klaviyo.com/api"
    MAX_RETRIES = 3
    RETRY_DELAY = 2  # seconds, doubles on each retry

    def __init__(self, api_key: str | None = None):
        self.api_key = api_key or os.environ.get("KLAVIYO_API_KEY")
        if not self.api_key:
            raise ValueError(
                "Klaviyo API key required. Set KLAVIYO_API_KEY env var "
                "or pass api_key to constructor."
            )
        self.headers = {
            "Authorization": f"Klaviyo-API-Key {self.api_key}",
            "revision": "2024-10-15",
            "Content-Type": "application/json",
            "Accept": "application/json",
        }

    # ── Core HTTP Methods ───────────────────────────────

    def get(self, endpoint: str, params: dict | None = None) -> dict:
        """GET request with retry logic."""
        return self._request("GET", endpoint, params=params)

    def post(self, endpoint: str, data: dict) -> dict:
        """POST request with retry logic."""
        return self._request("POST", endpoint, json=data)

    def patch(self, endpoint: str, data: dict) -> dict:
        """PATCH request with retry logic."""
        return self._request("PATCH", endpoint, json=data)

    def delete(self, endpoint: str) -> dict:
        """DELETE request with retry logic."""
        return self._request("DELETE", endpoint)

    # ── Internal ────────────────────────────────────────

    def _request(self, method: str, endpoint: str, **kwargs) -> dict:
        url = f"{self.BASE_URL}/{endpoint}"
        delay = self.RETRY_DELAY

        for attempt in range(self.MAX_RETRIES + 1):
            try:
                response = requests.request(
                    method, url, headers=self.headers, timeout=30, **kwargs
                )
                response.raise_for_status()
                if response.status_code == 204:
                    return {"status": "success"}
                return response.json()

            except requests.exceptions.HTTPError as e:
                status = e.response.status_code if e.response is not None else 0
                # Rate limited — wait and retry
                if status == 429 and attempt < self.MAX_RETRIES:
                    retry_after = int(
                        e.response.headers.get("Retry-After", delay)
                    )
                    time.sleep(retry_after)
                    delay *= 2
                    continue
                raise

            except requests.exceptions.ConnectionError:
                if attempt < self.MAX_RETRIES:
                    time.sleep(delay)
                    delay *= 2
                    continue
                raise

    def __repr__(self) -> str:
        masked = self.api_key[:6] + "..." if self.api_key else "None"
        return f"KlaviyoClient(api_key={masked})"
