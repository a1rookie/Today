"""
User Model
用户模型
"""

from datetime import datetime, date
from sqlalchemy import String, Text, Date, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base


class User(Base):
    """用户表"""
    __tablename__ = "users"
    
    id: Mapped[int] = mapped_column(primary_key=True, index=True, comment="用户ID")
    phone: Mapped[str] = mapped_column(String(20), unique=True, index=True, comment="手机号")
    password_hash: Mapped[str | None] = mapped_column(String(255), nullable=True, comment="密码哈希")
    
    # 用户信息
    nickname: Mapped[str | None] = mapped_column(String(50), nullable=True, comment="昵称")
    avatar: Mapped[str | None] = mapped_column(Text, nullable=True, comment="头像URL或base64")
    birthdate: Mapped[date | None] = mapped_column(Date, nullable=True, comment="出生日期")
    bio: Mapped[str | None] = mapped_column(Text, nullable=True, comment="个人简介")
    
    # 状态字段
    is_active: Mapped[bool] = mapped_column(default=True, comment="是否激活")
    is_verified: Mapped[bool] = mapped_column(default=False, comment="是否验证手机号")
    
    # 时间戳
    created_at: Mapped[datetime] = mapped_column(server_default=func.now(), comment="创建时间")
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(),
        onupdate=func.now(),
        comment="更新时间"
    )
    last_login_at: Mapped[datetime | None] = mapped_column(nullable=True, comment="最后登录时间")
    
    # 关系
    daily_records: Mapped[list["DailyRecord"]] = relationship(
        "DailyRecord",
        back_populates="user",
        cascade="all, delete-orphan"
    )
