from collections.abc import Callable

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import create_access_token, decode_access_token, verify_password
from app.db import get_db
from app.models.domain import RoleDefinitionModel, UserModel
from app.schemas.auth import AuthenticatedUser, TokenResponse

bearer_scheme = HTTPBearer(auto_error=False)


def authenticate_user(db: Session, username: str, password: str) -> TokenResponse:
    user = db.scalar(select(UserModel).where(UserModel.username == username, UserModel.is_active.is_(True)))
    if user is None or not verify_password(password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Credenciales invalidas")

    return TokenResponse(access_token=create_access_token(user.username, user.role_code))


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> AuthenticatedUser:
    if credentials is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Autenticacion requerida")

    try:
        payload = decode_access_token(credentials.credentials)
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token invalido") from exc

    user = db.scalar(select(UserModel).where(UserModel.username == payload["sub"], UserModel.is_active.is_(True)))
    if user is None or user.role is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Usuario no encontrado")

    return AuthenticatedUser(
        username=user.username,
        full_name=user.full_name,
        role_code=user.role_code,
        permissions=user.role.module_permissions,
    )


def require_permission(module: str, action: str) -> Callable[[AuthenticatedUser], AuthenticatedUser]:
    def dependency(current_user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
        allowed_actions = current_user.permissions.get(module, [])
        if action not in allowed_actions:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Permisos insuficientes")
        return current_user

    return dependency