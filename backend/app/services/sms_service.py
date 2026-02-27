"""
SMS Service
短信服务
"""

from typing import Tuple
import random
import structlog
from datetime import datetime, timedelta
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.config import settings
from app.core.redis import get_redis

logger = structlog.get_logger(__name__)


class SmsService:
    """短信发送服务抽象"""

    def send_sms(self, phone_number: str, sign_name: str, template_code: str, template_param: str) -> bool:
        """发送短信，返回是否成功"""
        raise NotImplementedError()


class NoopSmsService(SmsService):
    """不实际发送，仅记录日志（用于开发或当未配置提供商时）"""

    def send_sms(self, phone_number: str, sign_name: str, template_code: str, template_param: str) -> bool:
        logger.info(f"[NOOP SMS] to={phone_number} sign={sign_name} template={template_code} param={template_param}")
        return True


class AliyunSmsService(SmsService):
    """阿里云短信实现"""

    def __init__(self):
        self.access_key_id = settings.ALIYUN_ACCESS_KEY_ID
        self.access_key_secret = settings.ALIYUN_ACCESS_KEY_SECRET
        try:
            from alibabacloud_dypnsapi20170525.client import Client as Dypnsapi20170525Client
            from alibabacloud_dypnsapi20170525 import models as dypnsapi_20170525_models
            from alibabacloud_tea_openapi import models as open_api_models
            from alibabacloud_tea_util import models as util_models
            
            if not self.access_key_id or not self.access_key_secret:
                raise ValueError("Missing ALIYUN_ACCESS_KEY_ID or ALIYUN_ACCESS_KEY_SECRET")
            
            config = open_api_models.Config(
                access_key_id=self.access_key_id,
                access_key_secret=self.access_key_secret,
                endpoint='dypnsapi.aliyuncs.com'
            )
            self.client = Dypnsapi20170525Client(config)
            self.models = dypnsapi_20170525_models
            self.runtime_models = util_models
            self.sdk_available = True
        except Exception as e:
            logger.warning(f"Failed to initialize Aliyun SMS SDK: {e}")
            self.client = None
            self.models = None
            self.runtime_models = None
            self.sdk_available = False

    def send_sms(self, phone_number: str, sign_name: str, template_code: str, template_param: str) -> bool:
        if not (self.access_key_id and self.access_key_secret and self.sdk_available):
            logger.warning("Aliyun SMS not configured or SDK not installed - falling back to noop")
            return NoopSmsService().send_sms(phone_number, sign_name, template_code, template_param)

        try:
            if not self.models or not self.runtime_models or not self.client:
                return False
            
            request = self.models.SendSmsVerifyCodeRequest(
                sign_name=sign_name,
                template_code=template_code,
                phone_number=phone_number,
                template_param=template_param
            )
            
            runtime = self.runtime_models.RuntimeOptions()
            response = self.client.send_sms_verify_code_with_options(request, runtime)
            
            code = getattr(response.body, 'code', None)
            message = getattr(response.body, 'message', None)
            
            logger.info(f"Aliyun SMS response: Code={code}, Message={message}")
            
            return code == 'OK'
        except Exception as e:
            logger.exception(f"Aliyun SMS exception: {e}")
            return False


def get_sms_service() -> SmsService:
    """获取短信服务实例"""
    if settings.SMS_PROVIDER == 'aliyun':
        return AliyunSmsService()
    return NoopSmsService()


async def generate_and_store_code(
    phone: str,
    purpose: str = 'register',
    ip_address: str | None = None,
    user_agent: str | None = None,
    db: AsyncSession | None = None
) -> Tuple[str, int | None]:
    """
    生成6位数字验证码并存入Redis和数据库
    
    Returns:
        (code, log_id) - 验证码和数据库日志ID
    """
    redis_client = get_redis()
    if not redis_client:
        raise RuntimeError('Redis unavailable')

    # 防刷检查
    if db:
        from app.repositories.sms_log_repository import SmsLogRepository
        sms_repo = SmsLogRepository(db)
        
        phone_count_today = await sms_repo.count_by_phone_today(phone, purpose)
        if phone_count_today >= settings.MAX_SMS_PER_PHONE_PER_DAY:
            raise RuntimeError(f'手机号 {phone} 今日发送次数已达上限')
        
        if ip_address:
            ip_count_today = await sms_repo.count_by_ip_today(ip_address, purpose)
            if ip_count_today >= settings.MAX_SMS_PER_IP_PER_DAY:
                raise RuntimeError(f'IP {ip_address} 今日发送次数已达上限')

    # 检查限频
    rate_key = f"sms:ratelimit:{phone}:{purpose}"
    if await redis_client.exists(rate_key):
        raise RuntimeError(f'请在 {settings.SMS_RATE_LIMIT_SECONDS} 秒后重试')

    # 生成验证码
    code = ''.join([str(random.randint(0, 9)) for _ in range(6)])
    
    # 存入 Redis
    code_key = f"sms:code:{phone}:{purpose}"
    await redis_client.setex(code_key, settings.SMS_CODE_EXPIRE_SECONDS, code)
    await redis_client.setex(rate_key, settings.SMS_RATE_LIMIT_SECONDS, "1")
    
    # 存入数据库
    log_id = None
    if db:
        from app.models.sms_log import SmsLog
        sms_log = SmsLog(
            phone=phone,
            purpose=purpose,
            code=code,
            ip_address=ip_address,
            user_agent=user_agent,
            status="pending",
            expires_at=datetime.now() + timedelta(seconds=settings.SMS_CODE_EXPIRE_SECONDS)
        )
        db.add(sms_log)
        await db.commit()
        await db.refresh(sms_log)
        log_id = sms_log.id
    
    return code, log_id


async def verify_code(phone: str, code: str, purpose: str = 'register') -> bool:
    """
    验证短信验证码
    """
    redis_client = get_redis()
    if not redis_client:
        raise RuntimeError('Redis unavailable')
    
    code_key = f"sms:code:{phone}:{purpose}"
    stored_code = await redis_client.get(code_key)
    
    if not stored_code:
        return False
    
    if stored_code == code:
        # 验证成功，删除验证码
        await redis_client.delete(code_key)
        return True
    
    return False
