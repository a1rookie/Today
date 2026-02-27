"""
Redis Configuration
Redis 配置和连接管理
"""

import redis.asyncio as redis
from app.core.config import settings
import structlog

logger = structlog.get_logger(__name__)

_redis_client: redis.Redis | None = None


def get_redis() -> redis.Redis | None:
    """
    获取 Redis 客户端单例
    """
    global _redis_client
    
    if _redis_client is None:
        try:
            _redis_client = redis.from_url(
                settings.REDIS_URL,
                encoding="utf-8",
                decode_responses=True
            )
            logger.info("Redis client initialized")
        except Exception as e:
            logger.warning(f"Failed to initialize Redis client: {e}")
            return None
    
    return _redis_client


async def close_redis():
    """
    关闭 Redis 连接
    """
    global _redis_client
    if _redis_client:
        await _redis_client.close()
        _redis_client = None
        logger.info("Redis client closed")
