"""Small helper for consistent, translatable API errors."""

from __future__ import annotations

from fastapi import HTTPException, status


def api_error(status_code: int, code: str, message: str, extra: dict | None = None) -> HTTPException:
    detail: dict = {"code": code, "message": message}
    if extra:
        detail.update(extra)
    return HTTPException(status_code=status_code, detail=detail)


def not_found(resource: str = "Record") -> HTTPException:
    return api_error(status.HTTP_404_NOT_FOUND, "NOT_FOUND", f"{resource} was not found.")


def forbidden() -> HTTPException:
    return api_error(status.HTTP_403_FORBIDDEN, "FORBIDDEN", "You do not have access to this record.")
