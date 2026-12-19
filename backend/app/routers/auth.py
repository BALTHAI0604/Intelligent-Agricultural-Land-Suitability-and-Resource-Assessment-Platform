"""Authentication, profile and language preference APIs."""

from __future__ import annotations

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..errors import api_error
from ..models import User, UserPreference
from ..schemas import (
    LoginRequest,
    PasswordChange,
    PreferencesUpdate,
    ProfileUpdate,
    TokenOut,
    UserCreate,
    UserOut,
)
from ..security import create_access_token, get_current_user, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def register(payload: UserCreate, db: Session = Depends(get_db)) -> TokenOut:
    email = payload.email.lower().strip()
    if db.query(User).filter(User.email == email).first():
        raise api_error(status.HTTP_409_CONFLICT, "EMAIL_EXISTS", "An account with this email already exists.")

    user = User(
        full_name=payload.full_name.strip(),
        email=email,
        mobile_number=payload.mobile_number,
        state=payload.state.strip(),
        district=payload.district.strip(),
        village=payload.village.strip(),
        hashed_password=hash_password(payload.password),
        preferred_language=payload.preferred_language,
    )
    db.add(user)
    db.flush()
    db.add(UserPreference(user_id=user.id, language=payload.preferred_language))
    db.commit()
    db.refresh(user)

    return TokenOut(access_token=create_access_token(user.id), user=UserOut.model_validate(user))


@router.post("/login", response_model=TokenOut)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> TokenOut:
    user = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    if user is None or not verify_password(payload.password, user.hashed_password):
        raise api_error(
            status.HTTP_401_UNAUTHORIZED,
            "INVALID_CREDENTIALS",
            "Email or password is incorrect.",
        )
    if not user.is_active:
        raise api_error(status.HTTP_403_FORBIDDEN, "ACCOUNT_DISABLED", "This account is disabled.")
    return TokenOut(access_token=create_access_token(user.id), user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
def me(current_user: User = Depends(get_current_user)) -> UserOut:
    return UserOut.model_validate(current_user)


@router.put("/profile", response_model=UserOut)
def update_profile(
    payload: ProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserOut:
    user = db.get(User, current_user.id)
    if user is None:
        raise api_error(status.HTTP_404_NOT_FOUND, "USER_NOT_FOUND", "User was not found.")

    changes = payload.model_dump(exclude_unset=True)
    if "mobile_number" in changes and changes["mobile_number"] is not None:
        cleaned = "".join(c for c in changes["mobile_number"] if c.isdigit())
        if len(cleaned) < 10 or len(cleaned) > 15:
            raise api_error(status.HTTP_422_UNPROCESSABLE_ENTITY, "INVALID_MOBILE", "Mobile number must have 10 to 15 digits.")
        changes["mobile_number"] = cleaned

    for key, value in changes.items():
        if value is not None:
            setattr(user, key, value.strip() if isinstance(value, str) else value)
    db.commit()
    db.refresh(user)
    return UserOut.model_validate(user)


@router.put("/preferences", response_model=UserOut)
def update_preferences(
    payload: PreferencesUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserOut:
    user = db.get(User, current_user.id)
    if user is None:
        raise api_error(status.HTTP_404_NOT_FOUND, "USER_NOT_FOUND", "User was not found.")

    user.preferred_language = payload.language
    pref = db.query(UserPreference).filter(UserPreference.user_id == user.id).first()
    if pref is None:
        pref = UserPreference(user_id=user.id, language=payload.language)
        db.add(pref)
    else:
        pref.language = payload.language
    if payload.extra is not None:
        pref.extra = payload.extra
    db.commit()
    db.refresh(user)
    return UserOut.model_validate(user)


@router.put("/password")
def change_password(
    payload: PasswordChange,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    user = db.get(User, current_user.id)
    if user is None:
        raise api_error(status.HTTP_404_NOT_FOUND, "USER_NOT_FOUND", "User was not found.")
    if not verify_password(payload.current_password, user.hashed_password):
        raise api_error(
            status.HTTP_400_BAD_REQUEST,
            "INVALID_PASSWORD",
            "The current password is incorrect.",
        )
    if payload.current_password == payload.new_password:
        raise api_error(
            status.HTTP_400_BAD_REQUEST,
            "SAME_PASSWORD",
            "The new password must be different from the current password.",
        )
    user.hashed_password = hash_password(payload.new_password)
    db.commit()
    return {"message": "Password updated successfully."}
