"""
User Repository
用户数据访问层
"""

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.user import User
from datetime import datetime


class UserRepository:
    """用户仓储"""
    
    def __init__(self, db: AsyncSession):
        self.db = db
    
    async def get_by_phone(self, phone: str) -> User | None:
        """通过手机号获取用户"""
        result = await self.db.execute(
            select(User).where(User.phone == phone)
        )
        return result.scalar_one_or_none()
    
    async def get_by_id(self, user_id: int) -> User | None:
        """通过ID获取用户"""
        result = await self.db.execute(
            select(User).where(User.id == user_id)
        )
        return result.scalar_one_or_none()
    
    async def create(
        self,
        phone: str,
        password_hash: str | None = None,
        nickname: str | None = None,
    ) -> User:
        """创建用户"""
        user = User(
            phone=phone,
            password_hash=password_hash,
            nickname=nickname,
            is_verified=True,  # 通过短信验证码注册的用户默认已验证
        )
        self.db.add(user)
        await self.db.commit()
        await self.db.refresh(user)
        return user
    
    async def update_last_login(self, user_id: int) -> None:
        """更新最后登录时间"""
        user = await self.get_by_id(user_id)
        if user:
            user.last_login_at = datetime.now()
            await self.db.commit()
