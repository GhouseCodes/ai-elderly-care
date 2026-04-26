"""Audit logging middleware — logs all state-changing requests."""
import uuid
import time
from datetime import datetime, timezone
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response
from sqlalchemy import insert
from ..core.database import AsyncSessionLocal
from ..core.security import decode_access_token
from ..models.health import AuditLog


class AuditMiddleware(BaseHTTPMiddleware):
    """Logs all POST, PUT, PATCH, DELETE requests to audit_logs table."""

    AUDITABLE_METHODS = {"POST", "PUT", "PATCH", "DELETE"}

    async def dispatch(self, request: Request, call_next):
        if request.method not in self.AUDITABLE_METHODS:
            return await call_next(request)

        start_time = time.time()
        user_id = None

        # Extract user from auth header
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            payload = decode_access_token(auth[7:])
            if payload:
                user_id = payload.get("sub")

        response: Response = await call_next(request)
        duration = time.time() - start_time

        # Log to database
        try:
            async with AsyncSessionLocal() as session:
                log = AuditLog(
                    user_id=uuid.UUID(user_id) if user_id else None,
                    action=f"{request.method} {request.url.path}",
                    resource_type=request.url.path.split("/")[3] if len(request.url.path.split("/")) > 3 else "unknown",
                    ip_address=request.client.host if request.client else None,
                    new_values={"status_code": response.status_code, "duration_ms": round(duration * 1000)},
                )
                session.add(log)
                await session.commit()
        except Exception:
            pass  # Don't let audit failures break the app

        return response
