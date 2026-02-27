"""
Daily Record Schemas
每日记录相关的 Pydantic Schema
"""

from datetime import date as date_type, datetime
from pydantic import BaseModel, Field


class DailyRecordCreate(BaseModel):
    """创建每日记录 Schema"""
    date: date_type = Field(..., description="日期")
    worth_living: str | None = Field(None, description="今天哪件事没白活")
    observation: str | None = Field(None, description="观察内容")
    regret: str | None = Field(None, description="遗憾内容")
    is_worth_remembering: bool | None = Field(None, description="值得被记住吗")
    ai_message: str | None = Field(None, description="AI寄语")


class DailyRecordUpdate(BaseModel):
    """更新每日记录 Schema"""
    worth_living: str | None = Field(None, description="今天哪件事没白活")
    observation: str | None = Field(None, description="观察内容")
    regret: str | None = Field(None, description="遗憾内容")
    is_worth_remembering: bool | None = Field(None, description="值得被记住吗")
    ai_message: str | None = Field(None, description="AI寄语")


class DailyRecordResponse(BaseModel):
    """每日记录响应 Schema"""
    id: int
    user_id: int
    date: date_type
    worth_living: str | None
    observation: str | None
    regret: str | None
    is_worth_remembering: bool | None
    ai_message: str | None
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True


class SyncRecordsRequest(BaseModel):
    """同步记录请求 Schema"""
    records: list[DailyRecordCreate] = Field(..., description="要同步的记录列表")
    last_sync_time: datetime | None = Field(None, description="上次同步时间")


class SyncRecordsResponse(BaseModel):
    """同步记录响应 Schema"""
    synced_count: int = Field(..., description="成功同步的记录数")
    records: list[DailyRecordResponse] = Field(..., description="服务器端所有记录")
    sync_time: datetime = Field(..., description="本次同步时间")
