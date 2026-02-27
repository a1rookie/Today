"""
AI API Routes
AI相关的API路由
"""

from typing import Annotated
from fastapi import APIRouter, Depends
from app.core.deps import CurrentUser
from app.schemas.ai import AIMessageRequest, AIMessageResponse
from app.services.ai_service import ai_service
from app.core.logging_config import logger

router = APIRouter(prefix="/ai", tags=["ai"])


@router.post("/daily-message", response_model=AIMessageResponse)
async def generate_daily_message(
    data: AIMessageRequest,
    current_user: CurrentUser
) -> AIMessageResponse:
    """
    生成每日AI寄语
    
    需要用户登录
    """
    logger.info(f"User {current_user.id} requesting AI daily message")
    
    message = await ai_service.generate_daily_message(
        worth_living=data.worth_living,
        observation=data.observation,
        regret=data.regret,
        is_worth_remembering=data.is_worth_remembering
    )
    
    return AIMessageResponse(message=message)
