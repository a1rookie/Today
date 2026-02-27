"""  
User Schemas
用户相关的 Pydantic Schema
"""

from datetime import datetime, date
from pydantic import BaseModel, Field, field_validator


class SendSmsRequest(BaseModel):
    """发送短信验证码请求"""
    phone: str = Field(..., description="手机号", min_length=11, max_length=11)
    purpose: str = Field(..., description="用途: register, login, reset")
    
    @field_validator('phone')
    @classmethod
    def validate_phone(cls, v: str) -> str:
        if not v.isdigit():
            raise ValueError('手机号必须是数字')
        if not v.startswith('1'):
            raise ValueError('手机号格式不正确')
        return v
    
    @field_validator('purpose')
    @classmethod
    def validate_purpose(cls, v: str) -> str:
        if v not in ['register', 'login', 'reset']:
            raise ValueError('用途必须是 register, login 或 reset')
        return v


class UserRegister(BaseModel):
    """用户注册 Schema"""
    phone: str = Field(..., description="手机号", min_length=11, max_length=11)
    sms_code: str = Field(..., description="短信验证码", min_length=6, max_length=6)
    password: str | None = Field(None, description="密码（可选，支持无密码登录）", min_length=6, max_length=50)
    nickname: str | None = Field(None, description="昵称", max_length=50)


class UserLogin(BaseModel):
    """用户登录 Schema"""
    phone: str = Field(..., description="手机号", min_length=11, max_length=11)
    password: str | None = Field(None, description="密码")
    sms_code: str | None = Field(None, description="短信验证码")
    
    @field_validator('sms_code')
    @classmethod
    def validate_login_method(cls, v: str | None, info) -> str | None:
        """验证必须提供密码或验证码之一"""
        password = info.data.get('password')
        if not password and not v:
            raise ValueError('必须提供密码或短信验证码')
        return v


class UserResponse(BaseModel):
    """用户响应 Schema"""
    id: int
    phone: str
    nickname: str | None
    avatar: str | None
    birthdate: date | None
    bio: str | None
    is_active: bool
    is_verified: bool
    created_at: datetime
    last_login_at: datetime | None
    
    class Config:
        from_attributes = True


class UserUpdate(BaseModel):
    """用户更新 Schema"""
    nickname: str | None = Field(None, description="昵称", max_length=50)
    avatar: str | None = Field(None, description="头像URL或base64")
    birthdate: date | None = Field(None, description="出生日期")
    bio: str | None = Field(None, description="个人简介")


class ResetPassword(BaseModel):
    """重置密码 Schema"""
    phone: str = Field(..., description="手机号", min_length=11, max_length=11)
    sms_code: str = Field(..., description="短信验证码", min_length=6, max_length=6)
    new_password: str = Field(..., description="新密码", min_length=6, max_length=50)


class TokenResponse(BaseModel):
    """Token 响应 Schema"""
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserResponse
