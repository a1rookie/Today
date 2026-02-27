"""
Daily Records API Routes
每日记录相关接口
"""

from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import datetime
from app.core.database import get_db
from app.core.deps import CurrentUser
from app.schemas.daily_record import (
    DailyRecordCreate,
    DailyRecordUpdate,
    DailyRecordResponse,
    SyncRecordsRequest,
    SyncRecordsResponse
)
from app.repositories.daily_record_repository import DailyRecordRepository
import structlog

logger = structlog.get_logger(__name__)
router = APIRouter(prefix="/daily-records", tags=["Daily Records"])


@router.get("/", response_model=list[DailyRecordResponse])
async def get_all_records(
    user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """
    获取当前用户的所有记录
    """
    record_repo = DailyRecordRepository(db)
    records = await record_repo.get_all_by_user(user.id)
    return [DailyRecordResponse.model_validate(r) for r in records]


@router.get("/{date}", response_model=DailyRecordResponse)
async def get_record_by_date(
    date: str,
    user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """
    获取指定日期的记录
    """
    try:
        record_date = datetime.strptime(date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="日期格式错误，应为 YYYY-MM-DD"
        )
    
    record_repo = DailyRecordRepository(db)
    record = await record_repo.get_by_user_and_date(user.id, record_date)
    
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="记录不存在"
        )
    
    return DailyRecordResponse.model_validate(record)


@router.post("/", response_model=DailyRecordResponse, status_code=status.HTTP_201_CREATED)
async def create_record(
    data: DailyRecordCreate,
    user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """
    创建或更新记录
    """
    record_repo = DailyRecordRepository(db)
    
    # 使用 upsert 方法
    record = await record_repo.upsert(
        user_id=user.id,
        record_date=data.date,
        worth_living=data.worth_living,
        observation=data.observation,
        regret=data.regret,
        is_worth_remembering=data.is_worth_remembering,
        ai_message=data.ai_message
    )
    
    logger.info(f"Record created/updated for user {user.id}, date {data.date}")
    return DailyRecordResponse.model_validate(record)


@router.patch("/{date}", response_model=DailyRecordResponse)
async def update_record(
    date: str,
    data: DailyRecordUpdate,
    user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """
    更新指定日期的记录
    """
    try:
        record_date = datetime.strptime(date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="日期格式错误，应为 YYYY-MM-DD"
        )
    
    record_repo = DailyRecordRepository(db)
    record = await record_repo.get_by_user_and_date(user.id, record_date)
    
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="记录不存在"
        )
    
    # 更新字段
    update_data = data.model_dump(exclude_unset=True)
    record = await record_repo.update(record, **update_data)
    
    logger.info(f"Record updated for user {user.id}, date {date}")
    return DailyRecordResponse.model_validate(record)


@router.post("/sync", response_model=SyncRecordsResponse)
async def sync_records(
    data: SyncRecordsRequest,
    user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """
    同步记录（批量上传客户端记录，返回服务器端所有记录）
    """
    record_repo = DailyRecordRepository(db)
    synced_count = 0
    
    # 上传客户端记录
    for record_data in data.records:
        await record_repo.upsert(
            user_id=user.id,
            record_date=record_data.date,
            worth_living=record_data.worth_living,
            observation=record_data.observation,
            regret=record_data.regret,
            is_worth_remembering=record_data.is_worth_remembering,
            ai_message=record_data.ai_message
        )
        synced_count += 1
    
    # 获取服务器端所有记录
    if data.last_sync_time:
        # 增量同步：只返回上次同步后更新的记录
        records = await record_repo.get_updated_since(user.id, data.last_sync_time)
    else:
        # 全量同步：返回所有记录
        records = await record_repo.get_all_by_user(user.id)
    
    logger.info(f"Synced {synced_count} records for user {user.id}")
    
    return SyncRecordsResponse(
        synced_count=synced_count,
        records=[DailyRecordResponse.model_validate(r) for r in records],
        sync_time=datetime.now()
    )
