"""CLI entrypoint to launch the YEPP! server."""

from __future__ import annotations

import uvicorn

from .config import DEFAULT_HOST, DEFAULT_PORT


def main() -> None:
    uvicorn.run("yepp.app:app", host=DEFAULT_HOST, port=DEFAULT_PORT, reload=False)


if __name__ == "__main__":
    main()
