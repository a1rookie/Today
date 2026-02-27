"""
Application Configuration
应用配置管理
"""

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings"""
    
    # App Info
    APP_NAME: str = "Workspace Backend API"
    APP_VERSION: str = "0.1.0"
    DEBUG: bool = True
    
    # Database
    DATABASE_URL: str = "postgresql://user:password@localhost:5432/workspace"
    
    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"

    # SMS (短信) 配置
    SMS_PROVIDER: str = "aliyun"
    ALIYUN_ACCESS_KEY_ID: str | None = None
    ALIYUN_ACCESS_KEY_SECRET: str | None = None
    SMS_SIGN_NAME: str | None = None
    SMS_TEMPLATE_CODE: str | None = None
    SMS_REGION: str | None = "cn-hangzhou"
    SMS_CODE_EXPIRE_SECONDS: int = 300
    SMS_RATE_LIMIT_SECONDS: int = 60
    
    # SMS 防刷限制
    MAX_VERIFY_ATTEMPTS: int = 5
    MAX_SMS_PER_PHONE_PER_DAY: int = 10
    MAX_SMS_PER_IP_PER_DAY: int = 50
    
    # JWT
    SECRET_KEY: str = "your-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30
    
    # AI Service
    DEEPSEEK_API_KEY: str | None = None
    DEEPSEEK_API_BASE: str = "https://api.deepseek.com/v1"
    
    # CORS
    BACKEND_CORS_ORIGINS: str = "http://localhost:3000,http://localhost:8080"
    
    @property
    def cors_origins(self) -> list[str]:
        """Parse CORS origins from comma-separated string"""
        return [origin.strip() for origin in self.BACKEND_CORS_ORIGINS.split(",")]
    
    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
