"""
AI Schemas
AI相关的请求和响应模型
"""

from pydantic import BaseModel


class AIMessageRequest(BaseModel):
    """AI寄语请求"""
    worth_living: str | None = None
    observation: str | None = None
    regret: str | None = None
    is_worth_remembering: bool | None = None


class AIMessageResponse(BaseModel):
    """AI寄语响应"""
    message: str
