"""
Main Application
应用主入口
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from app.core.config import settings
from app.core.logging_config import setup_logging
from app.core.redis import get_redis, close_redis
from app.api.v1 import auth, daily_records, ai
import structlog

# 初始化日志系统
setup_logging()
logger = structlog.get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    应用生命周期管理
    """
    # Startup
    logger.info("Starting Workspace Backend API...")
    
    # 初始化 Redis
    try:
        redis_client = get_redis()
        if redis_client:
            logger.info("[OK] Redis initialized")
        else:
            logger.warning("[WARN] Redis unavailable")
    except Exception as e:
        logger.warning(f"[WARN] Redis initialization failed: {e}")
    
    yield
    
    # Shutdown
    logger.info("Shutting down Workspace Backend API...")
    await close_redis()


# 创建 FastAPI 应用
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    debug=settings.DEBUG,
    lifespan=lifespan,
)

# CORS 中间件
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# 全局异常处理
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """处理请求验证错误"""
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "code": "VALIDATION_ERROR",
            "message": "请求参数验证失败",
            "details": exc.errors(),
        },
    )


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """处理全局异常"""
    logger.exception(f"Unhandled exception: {exc}")
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "code": "INTERNAL_ERROR",
            "message": "服务器内部错误",
            "details": str(exc) if settings.DEBUG else None,
        },
    )


# 健康检查
@app.get("/health")
async def health_check():
    """健康检查"""
    return {"status": "healthy"}


@app.get("/ready")
async def readiness_check():
    """就绪检查"""
    # 检查 Redis
    redis_client = get_redis()
    redis_status = "ok" if redis_client else "unavailable"
    
    # 检查数据库
    # TODO: 添加数据库连接检查
    
    return {
        "status": "ready",
        "redis": redis_status,
    }


# 注册路由
app.include_router(auth.router, prefix="/api/v1")
app.include_router(daily_records.router, prefix="/api/v1")
app.include_router(ai.router, prefix="/api/v1")


@app.get("/")
async def root():
    """根路径"""
    return {
        "message": f"Welcome to {settings.APP_NAME}",
        "version": settings.APP_VERSION,
        "docs": "/docs",
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=settings.DEBUG,
    )
