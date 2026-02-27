"""
Daily Record Model
每日记录模型
"""

from datetime import datetime
from sqlalchemy import String, Text, Date, Index, ForeignKey, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base


class DailyRecord(Base):
    """每日记录表"""
    __tablename__ = "daily_records"
    
    id: Mapped[int] = mapped_column(primary_key=True, index=True, comment="记录ID")
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True, comment="用户ID")
    date: Mapped[datetime] = mapped_column(Date, index=True, comment="日期")
    
    # 记录内容
    worth_living: Mapped[str | None] = mapped_column(Text, nullable=True, comment="今天哪件事没白活（文本内容）")
    observation: Mapped[str | None] = mapped_column(Text, nullable=True, comment="观察内容")
    regret: Mapped[str | None] = mapped_column(Text, nullable=True, comment="遗憾内容")
    is_worth_remembering: Mapped[bool | None] = mapped_column(nullable=True, comment="值得被记住吗")
    ai_message: Mapped[str | None] = mapped_column(Text, nullable=True, comment="AI寄语")
    
    # 时间戳
    created_at: Mapped[datetime] = mapped_column(server_default=func.now(), comment="创建时间")
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(),
        onupdate=func.now(),
        comment="更新时间"
    )
    
    # 关系
    user: Mapped["User"] = relationship("User", back_populates="daily_records")
    
    # 索引优化
    __table_args__ = (
        Index('idx_user_date', 'user_id', 'date', unique=True),
    )
