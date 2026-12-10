from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User, UserRole
from app.schemas import LoginRequest, RegisterRequest, TokenPair, UserResponse
from app.core.security import create_access_token, create_refresh_token, decode_token, hash_password, verify_password
from app.api.dependencies import get_current_user

router = APIRouter(prefix="/auth", tags=["authentication"])


@router.post("/register", response_model=TokenPair)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    if db.scalar(select(User).where(User.email == payload.email.lower())):
        raise HTTPException(409, "Email is already registered")
    user = User(full_name=payload.full_name, email=payload.email.lower(), hashed_password=hash_password(payload.password), role=UserRole.patient)
    db.add(user)
    db.commit()
    db.refresh(user)
    return TokenPair(access_token=create_access_token(str(user.id), user.role.value), refresh_token=create_refresh_token(str(user.id)))


@router.post("/login", response_model=TokenPair)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(401, "Incorrect email or password")
    if not user.is_active:
        raise HTTPException(403, "Account is inactive")
    return TokenPair(access_token=create_access_token(str(user.id), user.role.value), refresh_token=create_refresh_token(str(user.id)))


@router.post("/refresh", response_model=TokenPair)
def refresh(refresh_token: str, db: Session = Depends(get_db)):
    try:
        payload = decode_token(refresh_token)
        if payload.get("type") != "refresh":
            raise HTTPException(401, "Invalid token type")
        user = db.get(User, int(payload["sub"]))
    except Exception:
        raise HTTPException(401, "Invalid or expired refresh token")
    if not user or not user.is_active:
        raise HTTPException(401, "Inactive or unknown account")
    return TokenPair(access_token=create_access_token(str(user.id), user.role.value), refresh_token=create_refresh_token(str(user.id)))


@router.get("/me", response_model=UserResponse)
def me(user: User = Depends(get_current_user)):
    return UserResponse(id=user.id, full_name=user.full_name, email=user.email, role=user.role.value, is_active=user.is_active)


@router.post("/logout")
def logout():
    return {"detail": "Logged out"}
