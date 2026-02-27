"""
Auth API Routes
认证相关接口
"""

from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import timedelta
from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.security import create_access_token, create_refresh_token, verify_password, get_password_hash
from app.schemas.user import UserRegister, UserLogin, TokenResponse, SendSmsRequest, UserResponse, UserUpdate, ResetPassword
from app.repositories.user_repository import UserRepository
from app.models.user import User
from app.services.sms_service import generate_and_store_code, verify_code, get_sms_service
from app.core.config import settings
import structlog

logger = structlog.get_logger(__name__)
router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/send-sms", status_code=status.HTTP_200_OK)
async def send_sms(
    request: Request,
    data: SendSmsRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """
    发送短信验证码
    """
    try:
        # 获取客户端信息
        ip_address = request.client.host if request.client else None
        user_agent = request.headers.get("user-agent")
        
        # 生成并存储验证码
        code, log_id = await generate_and_store_code(
            phone=data.phone,
            purpose=data.purpose,
            ip_address=ip_address,
            user_agent=user_agent,
            db=db
        )
        
        # 发送短信
        sms_service = get_sms_service()
        import json
        template_param = json.dumps({"code": code, "min": str(settings.SMS_CODE_EXPIRE_SECONDS // 60)})
        
        success = sms_service.send_sms(
            phone_number=data.phone,
            sign_name=settings.SMS_SIGN_NAME or "测试签名",
            template_code=settings.SMS_TEMPLATE_CODE or "SMS_123456789",
            template_param=template_param
        )
        
        if not success:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="发送短信失败"
            )
        
        logger.info(f"SMS sent successfully to {data.phone}, purpose={data.purpose}, log_id={log_id}")
        
        return {
            "message": "验证码发送成功",
            "expire_seconds": settings.SMS_CODE_EXPIRE_SECONDS
        }
    
    except RuntimeError as e:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=str(e)
        )
    except Exception as e:
        logger.exception(f"Failed to send SMS: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="发送验证码失败"
        )


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register(
    data: UserRegister,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """
    用户注册
    """
    # 验证短信验证码
    is_valid = await verify_code(data.phone, data.sms_code, purpose='register')
    if not is_valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="验证码无效或已过期"
        )
    
    # 检查手机号是否已注册
    user_repo = UserRepository(db)
    existing_user = await user_repo.get_by_phone(data.phone)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="该手机号已注册"
        )
    
    # 创建用户
    password_hash = get_password_hash(data.password) if data.password else None
    user = await user_repo.create(
        phone=data.phone,
        password_hash=password_hash,
        nickname=data.nickname or f"用户{data.phone[-4:]}"
    )
    
    # 更新最后登录时间
    await user_repo.update_last_login(user.id)
    
    # 生成 Token
    access_token = create_access_token(
        data={"sub": str(user.id)},
        expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    refresh_token = create_refresh_token(data={"sub": str(user.id)})
    
    logger.info(f"User registered successfully: {user.phone}")
    
    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=UserResponse.model_validate(user)
    )


@router.post("/login", response_model=TokenResponse)
async def login(
    data: UserLogin,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """
    用户登录（支持密码登录和验证码登录）
    """
    user_repo = UserRepository(db)
    user = await user_repo.get_by_phone(data.phone)
    
    # 验证码登录
    if data.sms_code:
        is_valid = await verify_code(data.phone, data.sms_code, purpose='login')
        if not is_valid:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="验证码无效或已过期"
            )
        
        # 如果用户不存在，自动注册
        if not user:
            user = await user_repo.create(
                phone=data.phone,
                nickname=f"用户{data.phone[-4:]}"
            )
    
    # 密码登录
    elif data.password:
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="手机号或密码错误"
            )
        
        if not user.password_hash:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="该账号未设置密码，请使用验证码登录"
            )
        
        if not verify_password(data.password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="手机号或密码错误"
            )
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="请提供密码或验证码"
        )
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="账号已被禁用"
        )
    
    # 更新最后登录时间
    await user_repo.update_last_login(user.id)
    
    # 生成 Token
    access_token = create_access_token(
        data={"sub": str(user.id)},
        expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    refresh_token = create_refresh_token(data={"sub": str(user.id)})
    
    logger.info(f"User logged in successfully: {user.phone}")
    
    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=UserResponse.model_validate(user)
    )


@router.get("/me", response_model=UserResponse)
async def get_current_user_info(
    user: Annotated[User, Depends(get_current_user)],
):
    """
    获取当前用户信息
    """
    return UserResponse.model_validate(user)


@router.patch("/me", response_model=UserResponse)
async def update_current_user(
    data: UserUpdate,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """
    更新当前用户信息
    """
    repo = UserRepository(db)
    
    # 更新用户信息
    update_data = data.model_dump(exclude_unset=True)
    if update_data:
        for field, value in update_data.items():
            setattr(user, field, value)
        
        await db.commit()
        await db.refresh(user)
    
    logger.info(f"User {user.id} updated profile: {list(update_data.keys())}")
    return UserResponse.model_validate(user)


@router.post("/reset-password", status_code=status.HTTP_200_OK)
async def reset_password(
    data: ResetPassword,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """
    重置密码（忘记密码）
    """
    # 验证短信验证码
    is_valid = await verify_code(data.phone, data.sms_code, purpose='reset')
    if not is_valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="验证码无效或已过期"
        )
    
    # 查找用户
    user_repo = UserRepository(db)
    user = await user_repo.get_by_phone(data.phone)
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="该手机号未注册"
        )
    
    # 更新密码
    user.password_hash = get_password_hash(data.new_password)
    await db.commit()
    
    logger.info(f"User {user.id} reset password successfully")
    
    return {
        "message": "密码重置成功"
    }
