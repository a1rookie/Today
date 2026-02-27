"""
Daily Record Repository
每日记录数据访问层
"""

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from app.models.daily_record import DailyRecord
from datetime import date, datetime


class DailyRecordRepository:
    """每日记录仓储"""
    
    def __init__(self, db: AsyncSession):
        self.db = db
    
    async def get_by_user_and_date(self, user_id: int, record_date: date) -> DailyRecord | None:
        """获取用户某天的记录"""
        result = await self.db.execute(
            select(DailyRecord).where(
                and_(
                    DailyRecord.user_id == user_id,
                    DailyRecord.date == record_date
                )
            )
        )
        return result.scalar_one_or_none()
    
    async def get_all_by_user(self, user_id: int) -> list[DailyRecord]:
        """获取用户所有记录"""
        result = await self.db.execute(
            select(DailyRecord)
            .where(DailyRecord.user_id == user_id)
            .order_by(DailyRecord.date.desc())
        )
        return list(result.scalars().all())
    
    async def get_updated_since(self, user_id: int, since: datetime) -> list[DailyRecord]:
        """获取某时间之后更新的记录"""
        result = await self.db.execute(
            select(DailyRecord)
            .where(
                and_(
                    DailyRecord.user_id == user_id,
                    DailyRecord.updated_at > since
                )
            )
            .order_by(DailyRecord.date.desc())
        )
        return list(result.scalars().all())
    
    async def create(self, user_id: int, record_date: date, **kwargs) -> DailyRecord:
        """创建记录"""
        record = DailyRecord(
            user_id=user_id,
            date=record_date,
            **kwargs
        )
        self.db.add(record)
        await self.db.commit()
        await self.db.refresh(record)
        return record
    
    async def update(self, record: DailyRecord, **kwargs) -> DailyRecord:
        """更新记录"""
        for key, value in kwargs.items():
            if hasattr(record, key) and value is not None:
                setattr(record, key, value)
        
        await self.db.commit()
        await self.db.refresh(record)
        return record
    
    async def upsert(self, user_id: int, record_date: date, **kwargs) -> DailyRecord:
        """创建或更新记录"""
        record = await self.get_by_user_and_date(user_id, record_date)
        
        if record:
            return await self.update(record, **kwargs)
        else:
            return await self.create(user_id, record_date, **kwargs)
