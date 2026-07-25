"""Supabase JWT 认证依赖。

前端用 @supabase/supabase-js 登录拿到 access_token（JWT，HS256，由 Supabase JWT secret 签名），
请求后端时放在 Authorization: Bearer <token>。后端用 SUPABASE_JWT_SECRET 校验。

- 生产环境必须配置 SUPABASE_JWT_SECRET（否则 401）。
- 开发环境未配置时放行（返回 dev 用户），方便本地联调。
"""
from __future__ import annotations

from typing import Any, Optional

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.config import settings, Environment

_bearer = HTTPBearer(auto_error=False)


async def get_current_user(
    creds: Optional[HTTPAuthorizationCredentials] = Depends(_bearer),
) -> dict[str, Any]:
    secret = settings.supabase_jwt_secret

    # 开发模式且未配置 secret：放行（仅本地）
    if not secret:
        if settings.environment == Environment.PRODUCTION:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="服务器未配置 SUPABASE_JWT_SECRET",
            )
        return {"sub": "dev", "email": "dev@local", "role": "authenticated"}

    if not creds or not creds.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="未提供认证凭据",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        payload: dict[str, Any] = jwt.decode(
            creds.credentials,
            secret,
            algorithms=["HS256"],
        )
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="凭据已过期，请重新登录")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="凭据无效")

    if not payload.get("sub"):
        raise HTTPException(status_code=401, detail="凭据缺少用户标识")

    return payload


async def require_admin(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    """要求已登录（管理端点用）。Supabase 默认 role=authenticated 即可访问 admin。"""
    return user
