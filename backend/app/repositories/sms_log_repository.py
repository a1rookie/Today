"""
SMS Log Repository
短信日志数据访问层
"""

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.models.sms_log import SmsLog
from datetime import datetime, timedelta


class SmsLogRepository:
    """短信日志仓储"""
    
    def __init__(self, db: AsyncSession):
        self.db = db
    
    async def count_by_phone_today(self, phone: str, purpose: str) -> int:
        """统计今日某手机号发送次数"""
        today_start = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
        result = await self.db.execute(
            select(func.count(SmsLog.id))
            .where(
                SmsLog.phone == phone,
                SmsLog.purpose == purpose,
                SmsLog.created_at >= today_start
            )
        )
        return result.scalar() or 0
    
    async def count_by_ip_today(self, ip_address: str, purpose: str) -> int:
        """统计今日某IP发送次数"""
        today_start = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
        result = await self.db.execute(
            select(func.count(SmsLog.id))
            .where(
                SmsLog.ip_address == ip_address,
                SmsLog.purpose == purpose,
                SmsLog.created_at >= today_start
            )
        )
        return result.scalar() or 0
